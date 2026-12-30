#!/usr/bin/env python3
"""Digest of fetched public market data. usage: analyze.py <datadir> [binance_perp_5m.json] [coin]"""
import json, sys, os, math
from datetime import datetime, timezone, timedelta

D = sys.argv[1]
BNF = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] != "-" else None
COIN = sys.argv[3] if len(sys.argv) > 3 else "ZEC"
BR = len(sys.argv) > 4 and sys.argv[4] == "brief"
ZR = 0.045
TZ = timezone(timedelta(hours=3))

def L(name):
    try:
        with open(os.path.join(D, name + ".json")) as f:
            return json.load(f)
    except Exception:
        return None

def ft(ms, fmt="%d/%m %H:%M"):
    return datetime.fromtimestamp(ms / 1000, TZ).strftime(fmt)

def hm(ms):
    return ft(ms, "%H:%M")

def M(x):
    return f"{x/1e6:,.2f}M"

def sma(vals, n):
    out = [None] * len(vals); s = 0.0
    for i, v in enumerate(vals):
        s += v
        if i >= n: s -= vals[i - n]
        if i >= n - 1: out[i] = s / n
    return out

def ema(vals, n):
    out = [None] * len(vals)
    if len(vals) < n: return out
    e = sum(vals[:n]) / n; out[n - 1] = e; k = 2 / (n + 1)
    for i in range(n, len(vals)):
        e = vals[i] * k + e * (1 - k); out[i] = e
    return out

def rsi(vals, n=14):
    out = [None] * len(vals)
    if len(vals) <= n: return out
    g = l = 0.0
    for i in range(1, n + 1):
        d = vals[i] - vals[i - 1]; g += max(d, 0); l += max(-d, 0)
    ag, al = g / n, l / n
    out[n] = 100 - 100 / (1 + ag / al) if al > 0 else 100.0
    for i in range(n + 1, len(vals)):
        d = vals[i] - vals[i - 1]
        ag = (ag * (n - 1) + max(d, 0)) / n; al = (al * (n - 1) + max(-d, 0)) / n
        out[i] = 100 - 100 / (1 + ag / al) if al > 0 else 100.0
    return out

def atr(c, n=14):
    trs = []
    for i, x in enumerate(c):
        if i == 0: trs.append(x['h'] - x['l'])
        else:
            pc = c[i - 1]['c']; trs.append(max(x['h'] - x['l'], abs(x['h'] - pc), abs(x['l'] - pc)))
    out = [None] * len(c)
    if len(c) < n: return out
    a = sum(trs[:n]) / n; out[n - 1] = a
    for i in range(n, len(c)):
        a = (a * (n - 1) + trs[i]) / n; out[i] = a
    return out

def okx_candles(*names):
    rows = {}
    for n in names:
        j = L(n)
        if not j or not j.get("data"): continue
        for r in j["data"]:
            rows[int(r[0])] = dict(t=int(r[0]), o=float(r[1]), h=float(r[2]), l=float(r[3]), c=float(r[4]),
                                   v=float(r[6]), q=float(r[7]), done=(r[8] == "1"))
    return [rows[k] for k in sorted(rows)]

def pivots(c, left, right, kind):
    out = []
    for i in range(left, len(c) - right):
        w = c[i - left:i + right + 1]
        if kind == 'H':
            v = c[i]['h']
            if v == max(x['h'] for x in w) and all(c[j]['h'] < v for j in range(i - left, i)): out.append(i)
        else:
            v = c[i]['l']
            if v == min(x['l'] for x in w) and all(c[j]['l'] > v for j in range(i - left, i)): out.append(i)
    return out

def cluster(points, tol):
    pts = sorted(points, key=lambda x: x[0]); cl = []
    for p in pts:
        if cl and p[0] - cl[-1][-1][0] <= tol and p[0] - cl[-1][0][0] <= 2 * tol: cl[-1].append(p)
        else: cl.append([p])
    return cl

# ---------- 1. SNAPSHOT ----------
tk = L("okx_ticker")["data"][0]
now = int(tk["ts"]); px = float(tk["last"])
inst = L("okx_inst")["data"][0]; CT = float(inst["ctVal"])
print(f"=== 1. SNAPSHOT  {ft(now, '%d/%m/%Y %H:%M:%S')} UTC+3  ({COIN}USDT) ===")
o24 = float(tk["open24h"])
print(f"OKX swap: last {px} bid {tk['bidPx']} ask {tk['askPx']} | 24h H {tk['high24h']} L {tk['low24h']} open {o24} chg {100*(px/o24-1):+.2f}% | UTCday open {tk['sodUtc0']} ({100*(px/float(tk['sodUtc0'])-1):+.2f}%) | 24h vol {float(tk['volCcy24h']):,.0f} {COIN} (~${float(tk['volCcy24h'])*px/1e9:.2f}B)")
mk = L("okx_mark"); ix = L("okx_index")
if mk and ix:
    print(f"OKX mark {mk['data'][0]['markPx']} index {ix['data'][0]['idxPx']} basis(last-index) {px-float(ix['data'][0]['idxPx']):+.2f}")
bs = L("bn_spot_24h")
if bs and "lastPrice" in bs:
    print(f"Binance SPOT: last {float(bs['lastPrice'])} 24h H {float(bs['highPrice'])} L {float(bs['lowPrice'])} chg {float(bs['priceChangePercent']):+.2f}% vol ${float(bs['quoteVolume'])/1e6:,.0f}M trades {bs['count']}")
bg = L("bg_ticker")
if bg and bg.get("data"):
    g = bg["data"][0]
    print(f"Bitget perp: last {g['lastPr']} mark {g['markPrice']} funding {float(g['fundingRate'])*100:.4f}% OI {float(g['holdingAmount']):,.0f} {COIN} (~${float(g['holdingAmount'])*px/1e6:,.0f}M) 24h vol ${float(g['usdtVolume'])/1e6:,.0f}M")
gt = L("gt_contract"); GM = None
if gt and "last_price" in gt:
    GM = float(gt.get("quanto_multiplier", 0) or 0)
    oi_g = float(gt.get("position_size", 0)) * GM
    print(f"Gate perp: last {gt['last_price']} mark {gt['mark_price']} funding {float(gt['funding_rate'])*100:.4f}% (indicative {float(gt['funding_rate_indicative'])*100:.4f}%) OI {oi_g:,.0f} {COIN} (~${oi_g*px/1e6:,.0f}M) mult {GM} | long_users/short_users n/a here")
hl = L("hl_ctx")
if isinstance(hl, list) and len(hl) == 2:
    try:
        i = [u["name"] for u in hl[0]["universe"]].index(COIN); h = hl[1][i]
        print(f"Hyperliquid: mark {h['markPx']} oracle {h['oraclePx']} funding/h {float(h['funding'])*100:.4f}% (x8={float(h['funding'])*800:.4f}%) OI {float(h['openInterest']):,.0f} {COIN} (~${float(h['openInterest'])*float(h['markPx'])/1e6:,.0f}M) 24h ntl ${float(h['dayNtlVlm'])/1e6:,.0f}M prevDay {h['prevDayPx']}")
    except Exception as e:
        print("Hyperliquid parse err", e)
cgb = L("cg_binance_futures")
if cgb and cgb.get("tickers"):
    for t in cgb["tickers"]:
        if t.get("symbol") in (f"{COIN}USDT", f"{COIN}_USDT") and t.get("contract_type") == "perpetual":
            lt = t.get("last_traded"); 
            print(f"Binance FUTURES via CoinGecko: last {t.get('last')} funding {t.get('funding_rate')}% OI ${float(t.get('open_interest_usd') or 0)/1e6:,.0f}M 24h vol ${float((t.get('converted_volume') or {}).get('usd') or 0)/1e6:,.0f}M spread {t.get('bid_ask_spread')} index {t.get('index')} basis {t.get('index_basis_percentage')} last_traded {ft(lt*1000) if lt else None}")
            break
    else:
        print("Binance FUTURES via CoinGecko: ticker not found")

# ---------- 2. HTF ----------
print("\n=== 2. HIGHER TIMEFRAMES (OKX swap candles; times UTC+3) ===")
c1d = okx_candles("okx_c1D"); c4h = okx_candles("okx_c4H"); c1h = okx_candles("okx_c1H"); c15 = okx_candles("okx_c15m")
def htf_line(c, label, nlast, fmt):
    cl = [x['c'] for x in c]
    m7, m25, m99 = sma(cl, 7), sma(cl, 25), sma(cl, 99); r = rsi(cl); a = atr(c)
    f = lambda v: f"{v:.2f}" if v is not None else "na"
    print(f"[{label}] close {cl[-1]} MA7 {f(m7[-1])} MA25 {f(m25[-1])} MA99 {f(m99[-1])} RSI14 {f(r[-1])} ATR14 {f(a[-1])} ({100*a[-1]/cl[-1]:.2f}%)")
    for x in c[-nlast:]:
        print(f"   {ft(x['t'], fmt)} O {x['o']:.2f} H {x['h']:.2f} L {x['l']:.2f} C {x['c']:.2f} {100*(x['c']/x['o']-1):+6.2f}% vol ${x['q']/1e6:,.0f}M{'' if x['done'] else ' (live)'}")
htf_line(c1d, "1D (UTC days)", 4 if BR else 16, "%d/%m")
if len(c1d) > 30:
    for n in (7, 14, 30, 60, 90):
        w = c1d[-n:]
        hi = max(w, key=lambda x: x['h']); lo = min(w, key=lambda x: x['l'])
        print(f"   {n}d range: H {hi['h']:.2f} ({ft(hi['t'], '%d/%m')})  L {lo['l']:.2f} ({ft(lo['t'], '%d/%m')})")
    ph = pivots(c1d, 3, 3, 'H'); pl = pivots(c1d, 3, 3, 'L')
    print("   1D pivot highs (last 10): " + "; ".join(f"{c1d[i]['h']:.2f}@{ft(c1d[i]['t'], '%d/%m')}" for i in ph[-10:]))
    print("   1D pivot lows  (last 10): " + "; ".join(f"{c1d[i]['l']:.2f}@{ft(c1d[i]['t'], '%d/%m')}" for i in pl[-10:]))
htf_line(c4h, "4H", 4 if BR else 14, "%d/%m %H:%M")
ph = pivots(c4h, 2, 2, 'H'); pl = pivots(c4h, 2, 2, 'L')
print("   4H pivot highs (last 10): " + "; ".join(f"{c4h[i]['h']:.2f}@{ft(c4h[i]['t'])}" for i in ph[-10:]))
print("   4H pivot lows  (last 10): " + "; ".join(f"{c4h[i]['l']:.2f}@{ft(c4h[i]['t'])}" for i in pl[-10:]))
htf_line(c1h, "1H", 8 if BR else 26, "%d/%m %H:%M")
ph = pivots(c1h, 3, 3, 'H'); pl = pivots(c1h, 3, 3, 'L')
print("   1H pivot highs (last 12): " + "; ".join(f"{c1h[i]['h']:.2f}@{ft(c1h[i]['t'])}" for i in ph[-12:]))
print("   1H pivot lows  (last 12): " + "; ".join(f"{c1h[i]['l']:.2f}@{ft(c1h[i]['t'])}" for i in pl[-12:]))
cl = [x['c'] for x in c15]
m7, m25, m99 = sma(cl, 7), sma(cl, 25), sma(cl, 99)
print(f"[15m] close {cl[-1]} MA7 {m7[-1]:.2f} MA25 {m25[-1]:.2f} MA99 {m99[-1]:.2f} RSI14 {rsi(cl)[-1]:.2f}")

# ---------- 3. 5m ----------
c5o = okx_candles("okx_c5m_1", "okx_c5m_2", "okx_c5m_3")
src = "OKX swap"
c5 = c5o
if BNF:
    b = json.load(open(BNF))
    asof = b.get("asof_ms", now)
    c5 = []
    for i in range(len(b["c"])):
        t = b["t0"] + i * 300000 if "t0" in b else b["t"][i] * 1000
        c5.append(dict(t=t, o=b["o"][i], h=b["h"][i], l=b["l"][i], c=b["c"][i], v=b["v"][i], q=b["v"][i] * b["c"][i], done=(asof - t) >= 300000))
    src = "BINANCE perp (TradingView)"
    om = {x['t']: x for x in c5o}; diffs = []; bad = []
    for x in c5:
        if x['t'] in om and x['done'] and om[x['t']]['done']:
            y = om[x['t']]
            dd = max(abs(x['c'] - y['c']), abs(x['h'] - y['h']), abs(x['l'] - y['l']))
            diffs.append(x['c'] - y['c'])
            if dd / x['c'] > 0.004 or not (x['l'] <= min(x['o'], x['c']) <= max(x['o'], x['c']) <= x['h']): bad.append((ft(x['t']), round(dd, 2)))
    if diffs:
        print(f"\n[check] Binance-vs-OKX closes: n={len(diffs)} mean diff {sum(diffs)/len(diffs):+.3f} max |diff| {max(abs(d) for d in diffs):.2f}; suspicious bars: {bad[:12]}")
    px5 = c5[-1]['c']
else:
    px5 = px
print(f"\n=== 3. 5m STRUCTURE  source: {src}  bars {len(c5)}  ({ft(c5[0]['t'])} -> {ft(c5[-1]['t'])})  price {px5} ===")
cl = [x['c'] for x in c5]
m7, m25, m99 = sma(cl, 7), sma(cl, 25), sma(cl, 99); r5 = rsi(cl); a5 = atr(c5)
e20 = ema(cl, 20)
A = a5[-1]
live = not c5[-1]['done']
li = len(c5) - 2 if live else len(c5) - 1   # last closed index
f = lambda v: f"{v:.2f}" if v is not None else "na"
print(f"MA7 {f(m7[-1])} MA25 {f(m25[-1])} MA99 {f(m99[-1])} | RSI14 {f(r5[-1])} | ATR14 {A:.2f} ({100*A/px5:.2f}%) | last candle {'LIVE' if live else 'closed'}")
print(f"last CLOSED candle {hm(c5[li]['t'])}: close {c5[li]['c']} vs MA7 {f(m7[li])} -> {'ABOVE' if c5[li]['c'] > m7[li] else 'BELOW'} by {c5[li]['c']-m7[li]:+.2f}; live price {px5} vs MA7(live) {f(m7[-1])} -> {px5-m7[-1]:+.2f}")
# streak & last cross
side = lambda i: (c5[i]['c'] > m7[i])
k = li
while k > 7 and m7[k - 1] is not None and side(k - 1) == side(li): k -= 1
print(f"MA7 streak: {li-k+1} consecutive closes {'above' if side(li) else 'below'} since {hm(c5[k]['t'])} (cross candle close {c5[k]['c']})")
print(f"MA order: {'MA7>MA25>MA99 (bull stack)' if m7[-1] > m25[-1] > m99[-1] else 'MA7<MA25<MA99 (bear stack)' if m7[-1] < m25[-1] < m99[-1] else 'mixed'}; price vs MA25 {px5-m25[-1]:+.2f}, vs MA99 {px5-m99[-1]:+.2f}")
ks = L("bn_spot_k5m")
if isinstance(ks, list) and len(ks) > 120:
    sc = [float(r[4]) for r in ks]; st = [int(r[0]) for r in ks]
    s7, s25, s99 = sma(sc, 7), sma(sc, 25), sma(sc, 99)
    sl = len(sc) - 2 if now - st[-1] < 300000 else len(sc) - 1
    kk = sl
    while kk > 7 and ((sc[kk - 1] > s7[kk - 1]) == (sc[sl] > s7[sl])): kk -= 1
    print(f"[Binance SPOT 5m cross-check] last closed {hm(st[sl])}: close {sc[sl]} vs MA7 {s7[sl]:.2f} -> {'ABOVE' if sc[sl] > s7[sl] else 'BELOW'} ({sc[sl]-s7[sl]:+.2f}); streak {sl-kk+1} since {hm(st[kk])}; live {sc[-1]} MA7 {s7[-1]:.2f} MA25 {s25[-1]:.2f} MA99 {s99[-1]:.2f}")
# taker map from OKX
tkm = {}
t5 = L("okx_taker_5m")
if t5 and t5.get("data"):
    for rr in t5["data"]: tkm[int(rr[0])] = (float(rr[2]), float(rr[1]))  # buy, sell (USDT)
print("last 30 candles (time O H L C | volZEC | MA7 | close vs MA7 | OKX taker net $):")
for i in range(max(0, len(c5) - 24), len(c5)):
    x = c5[i]; b = tkm.get(x['t'])
    net = f"{(b[0]-b[1])/1e6:+.2f}M" if b else "  n/a"
    uw = x['h'] - max(x['o'], x['c']); lw = min(x['o'], x['c']) - x['l']
    print(f"  {hm(x['t'])} {x['o']:.2f} {x['h']:.2f} {x['l']:.2f} {x['c']:.2f} | {x['v']:>8,.0f} | {f(m7[i])} | {'A' if x['c']>m7[i] else 'B'} {x['c']-m7[i]:+6.2f} | {net} | uw {uw:.2f} lw {lw:.2f}{'' if x['done'] else ' LIVE'}")
# ranges
def rng(c, label):
    hi = max(c, key=lambda x: x['h']); lo = min(c, key=lambda x: x['l'])
    print(f"  {label}: H {hi['h']:.2f} @ {ft(hi['t'])} | L {lo['l']:.2f} @ {ft(lo['t'])} | range {hi['h']-lo['l']:.2f} ({100*(hi['h']/lo['l']-1):.2f}%) | px pos {100*(px5-lo['l'])/(hi['h']-lo['l']):.0f}% of range")
print("ranges:")
for n, lb in ((12, "1h"), (48, "4h"), (144, "12h"), (288, "24h")):
    if len(c5) >= n: rng(c5[-n:], lb)
d0 = (now // 86400000) * 86400000
today = [x for x in c5 if x['t'] >= d0]
if today:
    rng(today, f"UTC day (since 03:00 local), open {today[0]['o']}")
    vw = sum(((x['h'] + x['l'] + x['c']) / 3) * x['v'] for x in today) / max(1e-9, sum(x['v'] for x in today))
    print(f"  session VWAP (from 03:00 local): {vw:.2f}  (price {px5-vw:+.2f})")
# volume profile 24h
w = c5[-288:]
lo_ = math.floor(min(x['l'] for x in w)); hi_ = math.ceil(max(x['h'] for x in w))
B = 2.0; nb = int((hi_ - lo_) / B) + 1; prof = [0.0] * nb
for x in w:
    i0 = int((x['l'] - lo_) / B); i1 = int((x['h'] - lo_) / B)
    for j in range(i0, i1 + 1): prof[j] += x['v'] / (i1 - i0 + 1)
tot = sum(prof); poc = max(range(nb), key=lambda j: prof[j])
loi = hii = poc; acc = prof[poc]
while acc < 0.7 * tot:
    up = prof[hii + 1] if hii + 1 < nb else -1; dn = prof[loi - 1] if loi - 1 >= 0 else -1
    if up >= dn: hii += 1; acc += up
    else: loi -= 1; acc += dn
top = sorted(range(nb), key=lambda j: -prof[j])[:8]
print(f"24h volume profile ($2 buckets): POC {lo_+poc*B:.0f}-{lo_+(poc+1)*B:.0f} | value area {lo_+loi*B:.0f} - {lo_+(hii+1)*B:.0f} | HVNs: " + ", ".join(f"{lo_+j*B:.0f}({100*prof[j]/tot:.1f}%)" for j in sorted(top)))
# pivots & zones
tol = max(0.001 * px5, 0.4 * A)
W = c5[-288:] if len(c5) >= 288 else c5
off = len(c5) - len(W)
PH = [i for i in pivots(c5, 3, 3, 'H') if i >= off]; PL = [i for i in pivots(c5, 3, 3, 'L') if i >= off]
def after(i, kind, n=8):
    seg = c5[i + 1:i + n + 1]
    if kind == 'H': return c5[i]['h'] - min([c5[i]['c']] + [x['l'] for x in seg])
    return max([c5[i]['c']] + [x['h'] for x in seg]) - c5[i]['l']
print(f"\n5m swing HIGHS last 24h (pivot 3/3), tol {tol:.2f}; zones sorted high->low. each touch: time high (upper-wick, drop within next 40min, bar vol):")
zs = cluster([(c5[i]['h'], i) for i in PH], tol)
for z in reversed(zs):
    lo_z = min(p[0] for p in z); hi_z = max(p[0] for p in z)
    if abs(lo_z / px5 - 1) > ZR and abs(hi_z / px5 - 1) > ZR: continue
    t = sorted(z, key=lambda p: p[1])
    tag = "ABOVE px" if lo_z > px5 else ("AT px" if hi_z >= px5 else "below px")
    print(f"  R {lo_z:.2f}-{hi_z:.2f} [{tag}, {100*(lo_z/px5-1):+.2f}%] n={len(z)}: " + " | ".join(f"{ft(c5[i]['t'])} {p:.2f} (uw {c5[i]['h']-max(c5[i]['o'],c5[i]['c']):.2f}, drop -{after(i,'H'):.2f}, v {c5[i]['v']:,.0f})" for p, i in t))
print(f"\n5m swing LOWS last 24h; zones sorted high->low. each touch: time low (lower-wick, bounce within next 40min, bar vol):")
zs = cluster([(c5[i]['l'], i) for i in PL], tol)
for z in reversed(zs):
    lo_z = min(p[0] for p in z); hi_z = max(p[0] for p in z)
    if abs(lo_z / px5 - 1) > ZR and abs(hi_z / px5 - 1) > ZR: continue
    t = sorted(z, key=lambda p: p[1])
    tag = "below px" if hi_z < px5 else ("AT px" if lo_z <= px5 else "ABOVE px")
    print(f"  S {lo_z:.2f}-{hi_z:.2f} [{tag}, {100*(hi_z/px5-1):+.2f}%] n={len(z)}: " + " | ".join(f"{ft(c5[i]['t'])} {p:.2f} (lw {min(c5[i]['o'],c5[i]['c'])-c5[i]['l']:.2f}, bounce +{after(i,'L'):.2f}, v {c5[i]['v']:,.0f})" for p, i in t))
# biggest candles
big = sorted(W, key=lambda x: -x['v'])[:8]
print("\ntop-8 volume 5m candles (24h): " + " | ".join(f"{ft(x['t'])} {'UP' if x['c']>=x['o'] else 'DN'} {x['o']:.1f}->{x['c']:.1f} (H {x['h']:.1f} L {x['l']:.1f}) v {x['v']:,.0f}" for x in sorted(big, key=lambda x: x['t'])))
print("hourly path last 24h (local hour: O H L C, vol ZEC):")
hrs = {}
for x in W:
    k = (x['t'] // 3600000) * 3600000
    if k not in hrs: hrs[k] = dict(o=x['o'], h=x['h'], l=x['l'], c=x['c'], v=x['v'])
    else:
        y = hrs[k]; y['h'] = max(y['h'], x['h']); y['l'] = min(y['l'], x['l']); y['c'] = x['c']; y['v'] += x['v']
print("  " + " | ".join(f"{hm(k)} {y['o']:.0f}/{y['h']:.0f}/{y['l']:.0f}/{y['c']:.0f} {y['v']/1000:.0f}k" for k, y in sorted(hrs.items())))

# ---------- 4. FLOWS ----------
print("\n=== 4. FLOWS (taker buy vs sell) ===")
if t5 and t5.get("data"):
    rows = sorted(((int(r[0]), float(r[2]), float(r[1])) for r in t5["data"]))  # t, buy, sell
    cur = rows[-1]; done = rows[:-1]
    print(f"OKX perp taker USDT, 5m bars: {len(rows)} ({ft(rows[0][0])} -> {ft(rows[-1][0])}); live bar buy {M(cur[1])} sell {M(cur[2])}")
    for n, lb in ((3, "15m"), (6, "30m"), (12, "1h"), (24, "2h"), (48, "4h"), (96, "8h")):
        s = done[-n:]
        if len(s) < n: continue
        bu = sum(x[1] for x in s); se = sum(x[2] for x in s)
        p0 = next((x['o'] for x in c5o if x['t'] == s[0][0]), None); p1 = next((x['c'] for x in c5o if x['t'] == s[-1][0]), None)
        print(f"  last {lb:>3}: buy {M(bu)} sell {M(se)} net {(bu-se)/1e6:+.2f}M buy% {100*bu/(bu+se):.1f} | OKX price {p0} -> {p1} ({(p1-p0) if p0 and p1 else 0:+.2f})")
    hb = {}
    for t, bu, se in done:
        k = (t // 3600000) * 3600000; y = hb.setdefault(k, [0, 0]); y[0] += bu; y[1] += se
    print("  by local hour: " + " | ".join(f"{hm(k)} net {(y[0]-y[1])/1e6:+.1f}M (b {y[0]/1e6:.0f} s {y[1]/1e6:.0f})" for k, y in sorted(hb.items())))
    # CVD over the window
    cvd = 0; path = []
    for t, bu, se in done:
        cvd += bu - se; path.append((t, cvd))
    mx = max(path, key=lambda x: x[1]); mn = min(path, key=lambda x: x[1])
    print(f"  CVD over window: end {cvd/1e6:+.1f}M, max {mx[1]/1e6:+.1f}M @ {hm(mx[0])}, min {mn[1]/1e6:+.1f}M @ {hm(mn[0])}")
t1 = L("okx_taker_1H")
if t1 and t1.get("data"):
    rows = sorted(((int(r[0]), float(r[2]), float(r[1])) for r in t1["data"]))[:-1]
    for n, lb in ((24, "24h"), (48, "48h"), (96, "96h")):
        s = rows[-n:]; bu = sum(x[1] for x in s); se = sum(x[2] for x in s)
        print(f"  OKX perp 1H data last {lb}: buy {M(bu)} sell {M(se)} net {(bu-se)/1e6:+.1f}M buy% {100*bu/(bu+se):.1f}")
k5 = L("bn_spot_k5m")
if isinstance(k5, list) and k5:
    rows = [(int(r[0]), float(r[10]), float(r[7]) - float(r[10]), float(r[1]), float(r[4])) for r in k5]  # t, buyQ, sellQ, o, c
    done = rows[:-1] if now - rows[-1][0] < 300000 else rows
    print(f"Binance SPOT taker USDT (klines): last price {rows[-1][4]}")
    for n, lb in ((3, "15m"), (6, "30m"), (12, "1h"), (48, "4h"), (96, "8h"), (288, "24h")):
        s = done[-n:]; bu = sum(x[1] for x in s); se = sum(x[2] for x in s)
        print(f"  last {lb:>3}: buy {M(bu)} sell {M(se)} net {(bu-se)/1e6:+.2f}M buy% {100*bu/(bu+se):.1f} | price {s[0][3]} -> {s[-1][4]}")
    hb = {}
    for t, bu, se, _, _ in done[-144:]:
        k = (t // 3600000) * 3600000; y = hb.setdefault(k, [0, 0]); y[0] += bu; y[1] += se
    print("  by local hour: " + " | ".join(f"{hm(k)} {(y[0]-y[1])/1e6:+.2f}M" for k, y in sorted(hb.items())))
bt = L("bg_taker")
if bt and bt.get("data"):
    rows = sorted(((int(x["ts"]), float(x["buyVolume"]), float(x["sellVolume"])) for x in bt["data"]))
    for n, lb in ((3, "15m"), (12, "1h"), (len(rows), f"{len(rows)*5}m")):
        s = rows[-n:]; bu = sum(x[1] for x in s); se = sum(x[2] for x in s)
        print(f"Bitget perp taker ({COIN}) last {lb}: buy {bu:,.0f} sell {se:,.0f} net {bu-se:+,.0f} buy% {100*bu/(bu+se):.1f} (to {hm(rows[-1][0])})")
gs = L("gt_stats_5m")
if isinstance(gs, list) and gs and GM:
    for n, lb in ((3, "15m"), (12, "1h"), (48, "4h"), (len(gs), f"{len(gs)*5//60}h")):
        s = gs[-n:]; bu = sum(x["long_taker_size"] for x in s) * GM; se = sum(x["short_taker_size"] for x in s) * GM
        print(f"Gate perp taker ({COIN}) last {lb}: buy {bu:,.0f} sell {se:,.0f} net {bu-se:+,.0f} buy% {100*bu/(bu+se):.1f}")

# ---------- 5. ORDER BOOKS ----------
print("\n=== 5. ORDER BOOK WALLS ===")
def book(label, bids, asks, passes=((1.0, 0.03, 6),), singles=True):
    if not bids or not asks: print(label, "no data"); return
    bb = max(p for p, _ in bids); ba = min(p for p, _ in asks); mid = (bb + ba) / 2
    print(f"{label}: best bid {bb} ask {ba} | levels b{len(bids)} a{len(asks)} | covers {min(p for p,_ in bids):.2f} .. {max(p for p,_ in asks):.2f}")
    out = []
    for pc in (0.0025, 0.005, 0.01, 0.02, 0.05):
        sb = sum(q for p, q in bids if p >= mid * (1 - pc)); sa = sum(q for p, q in asks if p <= mid * (1 + pc))
        out.append(f"±{pc*100:g}%: bids ${sb*mid/1e6:.2f}M vs asks ${sa*mid/1e6:.2f}M (b/a {sb/sa if sa else 0:.2f})")
    print("  depth " + " | ".join(out))
    for bucket, rngp, topn in passes:
        for side, lv in (("ASK", asks), ("BID", bids)):
            bk = {}
            for p, q in lv:
                if abs(p / mid - 1) > rngp: continue
                k = math.floor(p / bucket) * bucket; bk[k] = bk.get(k, 0) + q
            topb = sorted(bk.items(), key=lambda kv: -kv[1])[:topn]
            topb = sorted(topb, key=lambda kv: kv[0], reverse=(side == "BID"))
            print(f"  {side} walls ${bucket:g} buckets ±{rngp*100:g}%: " + " | ".join(f"{k:.0f}-{k+bucket:.0f}: {q:,.0f} (${q*k/1e6:.2f}M)" for k, q in topb))
    if singles:
        for side, lv in (("ASK", asks), ("BID", bids)):
            big = sorted(((p, q) for p, q in lv if abs(p / mid - 1) <= 0.05), key=lambda x: -x[1])[:6]
            print(f"  {side} biggest single levels: " + " | ".join(f"{p}: {q:,.0f} (${p*q/1e6:.2f}M)" for p, q in sorted(big, key=lambda x: x[0], reverse=(side == "BID"))))
ob = L("okx_books")
if ob and ob.get("data"):
    o = ob["data"][0]
    book("OKX perp", [(float(p), float(s) * CT) for p, s, *_ in o["bids"]], [(float(p), float(s) * CT) for p, s, *_ in o["asks"]])
bd = L("bn_spot_depth")
if bd and bd.get("bids"):
    book("Binance SPOT", [(float(p), float(q)) for p, q in bd["bids"]], [(float(p), float(q)) for p, q in bd["asks"]], passes=((1.0, 0.03, 8), (5.0, 0.06, 8)))
gb = L("gt_book")
if gb and gb.get("bids") and GM:
    book("Gate perp", [(float(x["p"]), float(x["s"]) * GM) for x in gb["bids"]], [(float(x["p"]), float(x["s"]) * GM) for x in gb["asks"]])
bgd = L("bg_depth")
if bgd and bgd.get("data"):
    book("Bitget perp", [(float(p), float(q)) for p, q in bgd["data"]["bids"]], [(float(p), float(q)) for p, q in bgd["data"]["asks"]], passes=(), singles=False)

# ---------- 6. DERIVATIVES ----------
print("\n=== 6. DERIVATIVES POSITIONING ===")
fu = L("okx_funding")
if fu and fu.get("data"):
    x = fu["data"][0]
    print(f"OKX funding now {float(x['fundingRate'])*100:.4f}% (settles {ft(int(x['fundingTime']))}), premium {float(x['premium'])*100:.4f}%, last settled {float(x['settFundingRate'])*100:.4f}%")
fh_ = L("okx_funding_hist")
if fh_ and fh_.get("data"):
    print("  OKX funding history (newest first): " + ", ".join(f"{ft(int(x['fundingTime']), '%d/%m %H')}h {float(x['realizedRate'])*100:.4f}%" for x in fh_["data"][:12]))
oi = L("okx_oi")
if oi and oi.get("data"):
    x = oi["data"][0]; print(f"OKX OI now {float(x['oiCcy']):,.0f} {COIN} (${float(x['oiUsd'])/1e6:,.1f}M)")
def oi_changes(name, steps):
    j = L(name)
    if not j or not j.get("data"): return
    rows = sorted((int(r[0]), float(r[2]), float(r[3])) for r in j["data"])
    last = rows[-1]; out = []
    for n, lb in steps:
        if len(rows) > n:
            p = rows[-1 - n]; out.append(f"{lb}: {100*(last[1]/p[1]-1):+.2f}% ({p[1]:,.0f}->{last[1]:,.0f} {COIN}; px {p[2]/p[1]:.1f}->{last[2]/last[1]:.1f})")
    print(f"  OI change [{name}] " + " | ".join(out))
    mx = max(rows, key=lambda r: r[1]); mn = min(rows, key=lambda r: r[1])
    print(f"    window {ft(rows[0][0])}->{ft(rows[-1][0])}: max {mx[1]:,.0f} @ {ft(mx[0])}, min {mn[1]:,.0f} @ {ft(mn[0])}")
oi_changes("okx_oi_hist_5m", ((3, "15m"), (12, "1h"), (24, "2h"), (48, "4h"), (96, "8h")))
oi_changes("okx_oi_hist_1H", ((4, "4h"), (12, "12h"), (24, "24h"), (48, "48h"), (96, "96h")))
def ls(name, label, steps=((12, "1h ago"), (48, "4h ago"), (96, "8h ago"))):
    j = L(name)
    if not j or not j.get("data"): return
    rows = sorted((int(r[0]), float(r[1])) for r in j["data"])
    v = rows[-1][1]
    print(f"  {label}: {v:.3f} (long share {100*v/(1+v):.1f}%) | " + ", ".join(f"{lb} {rows[-1-n][1]:.3f}" for n, lb in steps if len(rows) > n) + f" | window min {min(r[1] for r in rows):.3f} max {max(r[1] for r in rows):.3f}")
ls("okx_ls_acct_5m", "OKX L/S accounts (all) 5m")
ls("okx_ls_top_acct_5m", "OKX L/S accounts (top traders) 5m")
ls("okx_ls_top_pos_5m", "OKX L/S positions (top traders) 5m")
ls("okx_ls_acct_1H", "OKX L/S accounts (all) 1H", ((24, "24h ago"), (48, "48h ago"), (96, "96h ago")))
ls("okx_ls_top_pos_1H", "OKX L/S positions (top) 1H", ((24, "24h ago"), (48, "48h ago"), (96, "96h ago")))
ba_ = L("bg_ls_acct"); bp_ = L("bg_ls_pos")
if ba_ and ba_.get("data"):
    x = sorted(ba_["data"], key=lambda r: int(r["ts"]))
    print(f"  Bitget L/S accounts: {x[-1]['longShortAccountRatio']} (long {float(x[-1]['longAccountRatio'])*100:.1f}%) at {hm(int(x[-1]['ts']))}; first in window {x[0]['longShortAccountRatio']} at {hm(int(x[0]['ts']))}")
if bp_ and bp_.get("data"):
    x = sorted(bp_["data"], key=lambda r: int(r["ts"]))
    print(f"  Bitget L/S positions: {x[-1]['longShortPositionRatio']} (long {float(x[-1]['longPositionRatio'])*100:.1f}%)")
if isinstance(gs, list) and gs:
    x = gs[-1]
    print(f"  Gate: lsr_account {x['lsr_account']:.3f} (users long {x['long_users']} short {x['short_users']}), top_lsr_size {x['top_lsr_size']:.3f}, top_lsr_account {x['top_lsr_account']:.3f}, OI ${x['open_interest_usd']/1e6:,.0f}M | 1h ago lsr_account {gs[-13]['lsr_account']:.3f} OI ${gs[-13]['open_interest_usd']/1e6:,.0f}M | {len(gs)*5//60}h ago lsr_account {gs[0]['lsr_account']:.3f} OI ${gs[0]['open_interest_usd']/1e6:,.0f}M")
g1 = L("gt_stats_1h")
if isinstance(g1, list) and g1:
    print("  Gate liquidations by local hour (long liq $ / short liq $), last 24h: " + " | ".join(f"{hm(x['time']*1000)} L {x['long_liq_usd']/1e3:.0f}k S {x['short_liq_usd']/1e3:.0f}k" for x in g1[-24:]))
    s = g1[-24:]
    print(f"    24h totals: long liq ${sum(x['long_liq_usd'] for x in s)/1e6:.2f}M, short liq ${sum(x['short_liq_usd'] for x in s)/1e6:.2f}M | OI 24h ago ${s[0]['open_interest_usd']/1e6:,.0f}M -> now ${s[-1]['open_interest_usd']/1e6:,.0f}M")
lq = L("okx_liq")
if lq and lq.get("data"):
    det = []
    for blk in lq["data"]:
        det += blk.get("details", [])
    if det:
        det = sorted(det, key=lambda x: int(x["ts"]))
        hb = {}
        for x in det:
            k = (int(x["ts"]) // 3600000) * 3600000; y = hb.setdefault(k, [0.0, 0.0])
            usd = float(x["sz"]) * CT * float(x["bkPx"])
            if x["posSide"] == "long": y[0] += usd
            else: y[1] += usd
        print(f"  OKX liquidation orders: {len(det)} from {ft(int(det[0]['ts']))} to {ft(int(det[-1]['ts']))}: " + " | ".join(f"{hm(k)} longs ${y[0]/1e3:.0f}k shorts ${y[1]/1e3:.0f}k" for k, y in sorted(hb.items())))
        bigl = sorted(det, key=lambda x: -float(x["sz"]))[:6]
        print("    largest: " + " | ".join(f"{ft(int(x['ts']))} {x['posSide']} liq @ {x['bkPx']} ${float(x['sz'])*CT*float(x['bkPx'])/1e3:.0f}k" for x in bigl))

# ---------- 7. BTC ----------
print("\n=== 7. BTC CONTEXT ===")
bt_ = L("okx_btc_ticker")
b5 = okx_candles("okx_btc_c5m"); b1h = okx_candles("okx_btc_c1H"); b1d = okx_candles("okx_btc_c1D")
if bt_ and bt_.get("data"):
    x = bt_["data"][0]; bp = float(x["last"])
    print(f"BTC perp {bp} | 24h {100*(bp/float(x['open24h'])-1):+.2f}% (H {x['high24h']} L {x['low24h']}) | UTC day {100*(bp/float(x['sodUtc0'])-1):+.2f}%")
if b5:
    cl = [x['c'] for x in b5]; m7b, m25b, m99b = sma(cl, 7), sma(cl, 25), sma(cl, 99)
    print(f"BTC 5m: MA7 {m7b[-1]:.1f} MA25 {m25b[-1]:.1f} MA99 {m99b[-1]:.1f} RSI {rsi(cl)[-1]:.1f} | 1h chg {100*(cl[-1]/cl[-13]-1):+.2f}% 4h chg {100*(cl[-1]/cl[-49]-1):+.2f}%")
    zm = {x['t']: x['c'] for x in c5o}; bm = {x['t']: x['c'] for x in b5}
    ts = sorted(set(zm) & set(bm))[-145:]
    rz = [zm[ts[i]] / zm[ts[i - 1]] - 1 for i in range(1, len(ts))]; rb = [bm[ts[i]] / bm[ts[i - 1]] - 1 for i in range(1, len(ts))]
    mz, mb = sum(rz) / len(rz), sum(rb) / len(rb)
    cov = sum((a - mz) * (b - mb) for a, b in zip(rz, rb)); vz = sum((a - mz) ** 2 for a in rz); vb = sum((b - mb) ** 2 for b in rb)
    print(f"corr(5m returns {COIN} vs BTC, last 12h) = {cov/math.sqrt(vz*vb):.2f}; {COIN} 12h {100*(zm[ts[-1]]/zm[ts[0]]-1):+.2f}% vs BTC {100*(bm[ts[-1]]/bm[ts[0]]-1):+.2f}%")
if b1d:
    print("BTC daily closes: " + " | ".join(f"{ft(x['t'], '%d/%m')} {x['c']:.0f} ({100*(x['c']/x['o']-1):+.1f}%)" for x in b1d[-8:]))
    cl = [x['c'] for x in b1d]
    print(f"BTC 1D MA7 {sma(cl,7)[-1]:.0f} MA25 {sma(cl,25)[-1]:.0f} RSI {rsi(cl)[-1]:.1f}")

# ---------- 8. MARKET ----------
print("\n=== 8. MARKET (CoinGecko) ===")
cg = L("cg_global")
if cg and cg.get("data"):
    x = cg["data"]
    print(f"total mcap ${x['total_market_cap']['usd']/1e12:.3f}T ({x['market_cap_change_percentage_24h_usd']:+.2f}% 24h) | BTC dom {x['market_cap_percentage']['btc']:.1f}% ETH dom {x['market_cap_percentage']['eth']:.1f}% | 24h vol ${x['total_volume']['usd']/1e9:.0f}B")
cc = L("cg_coin")
if cc and cc.get("market_data"):
    m = cc["market_data"]
    print(f"{COIN}: price ${m['current_price']['usd']} rank #{cc.get('market_cap_rank')} mcap ${m['market_cap']['usd']/1e9:.2f}B vol24h ${m['total_volume']['usd']/1e9:.2f}B | 24h {m['price_change_percentage_24h']:+.1f}% 7d {m['price_change_percentage_7d']:+.1f}% 14d {m['price_change_percentage_14d']:+.1f}% 30d {m['price_change_percentage_30d']:+.1f}% 1y {m['price_change_percentage_1y']:+.1f}% | ATH ${m['ath']['usd']} ({m['ath_date']['usd'][:10]}, {m['ath_change_percentage']['usd']:+.1f}%) | circ {m['circulating_supply']:,.0f}")
