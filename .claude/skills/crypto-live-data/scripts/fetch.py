#!/usr/bin/env python3
"""Fetch public market data for a perp (default ZEC) into an output dir. No keys, read-only."""
import json, subprocess, sys, time, os
out = sys.argv[1]
coin = sys.argv[2] if len(sys.argv) > 2 else "ZEC"
os.makedirs(out, exist_ok=True)

def get(name, url, pause=0.15, data=None):
    p = os.path.join(out, name + ".json")
    cmd = ["curl", "-s", "-m", "25", "-o", p, "-w", "%{http_code}"]
    if data is not None:
        cmd += ["-H", "Content-Type: application/json", "-d", data]
    cmd.append(url)
    r = subprocess.run(cmd, capture_output=True, text=True)
    code = r.stdout.strip()
    size = os.path.getsize(p) if os.path.exists(p) else 0
    print(f"{name:34s} {code:>4s} {size:>9d}")
    time.sleep(pause)
    try:
        with open(p) as f:
            return json.load(f)
    except Exception:
        return None

OKX = "https://www.okx.com"
I = f"{coin}-USDT-SWAP"
get("okx_ticker", f"{OKX}/api/v5/market/ticker?instId={I}")
get("okx_inst", f"{OKX}/api/v5/public/instruments?instType=SWAP&instId={I}")
get("okx_mark", f"{OKX}/api/v5/public/mark-price?instType=SWAP&instId={I}")
get("okx_index", f"{OKX}/api/v5/market/index-tickers?instId={coin}-USDT")
# 5m candles, 3 pages (900 bars = 75h)
after = None
for k in (1, 2, 3):
    u = f"{OKX}/api/v5/market/candles?instId={I}&bar=5m&limit=300" + (f"&after={after}" if after else "")
    d = get(f"okx_c5m_{k}", u)
    try:
        after = d["data"][-1][0]
    except Exception:
        break
for bar, nm in (("15m", "15m"), ("1H", "1H"), ("4H", "4H"), ("1Dutc", "1D")):
    get(f"okx_c{nm}", f"{OKX}/api/v5/market/candles?instId={I}&bar={bar}&limit=300")
get("okx_books", f"{OKX}/api/v5/market/books?instId={I}&sz=400")
get("okx_trades", f"{OKX}/api/v5/market/trades?instId={I}&limit=500")
get("okx_funding", f"{OKX}/api/v5/public/funding-rate?instId={I}")
get("okx_funding_hist", f"{OKX}/api/v5/public/funding-rate-history?instId={I}&limit=30")
get("okx_oi", f"{OKX}/api/v5/public/open-interest?instType=SWAP&instId={I}")
R = f"{OKX}/api/v5/rubik/stat"
for per in ("5m", "1H"):
    get(f"okx_taker_{per}", f"{R}/taker-volume-contract?instId={I}&period={per}&unit=2&limit=100", 0.5)
    get(f"okx_oi_hist_{per}", f"{R}/contracts/open-interest-history?instId={I}&period={per}&limit=100", 0.5)
    get(f"okx_ls_acct_{per}", f"{R}/contracts/long-short-account-ratio-contract?instId={I}&period={per}&limit=100", 0.5)
    get(f"okx_ls_top_acct_{per}", f"{R}/contracts/long-short-account-ratio-contract-top-trader?instId={I}&period={per}&limit=100", 0.5)
    get(f"okx_ls_top_pos_{per}", f"{R}/contracts/long-short-position-ratio-contract-top-trader?instId={I}&period={per}&limit=100", 0.5)
get("okx_liq", f"{OKX}/api/v5/public/liquidation-orders?instType=SWAP&instFamily={coin}-USDT&state=filled&limit=100")
get("okx_btc_ticker", f"{OKX}/api/v5/market/ticker?instId=BTC-USDT-SWAP")
get("okx_btc_c5m", f"{OKX}/api/v5/market/candles?instId=BTC-USDT-SWAP&bar=5m&limit=300")
get("okx_btc_c1H", f"{OKX}/api/v5/market/candles?instId=BTC-USDT-SWAP&bar=1H&limit=300")
get("okx_btc_c1D", f"{OKX}/api/v5/market/candles?instId=BTC-USDT-SWAP&bar=1Dutc&limit=60")

# Binance SPOT official public market-data host (futures API is geo-blocked from here)
BN = "https://data-api.binance.vision"
get("bn_spot_24h", f"{BN}/api/v3/ticker/24hr?symbol={coin}USDT")
get("bn_spot_k5m", f"{BN}/api/v3/klines?symbol={coin}USDT&interval=5m&limit=1000")
get("bn_spot_k1h", f"{BN}/api/v3/klines?symbol={coin}USDT&interval=1h&limit=500")
get("bn_spot_depth", f"{BN}/api/v3/depth?symbol={coin}USDT&limit=5000")

BG = "https://api.bitget.com/api/v2/mix/market"
q = f"symbol={coin}USDT&productType=USDT-FUTURES"
get("bg_ticker", f"{BG}/ticker?{q}")
get("bg_depth", f"{BG}/merge-depth?{q}&precision=scale0&limit=max")
get("bg_oi", f"{BG}/open-interest?{q}")
get("bg_funding", f"{BG}/current-fund-rate?{q}")
get("bg_ls_acct", f"{BG}/account-long-short?symbol={coin}USDT&period=5m")
get("bg_ls_pos", f"{BG}/position-long-short?symbol={coin}USDT&period=5m")
get("bg_taker", f"{BG}/taker-buy-sell?symbol={coin}USDT&period=5m")

GT = "https://api.gateio.ws/api/v4/futures/usdt"
get("gt_contract", f"{GT}/contracts/{coin}_USDT")
get("gt_book", f"{GT}/order_book?contract={coin}_USDT&limit=200")
get("gt_stats_5m", f"{GT}/contract_stats?contract={coin}_USDT&interval=5m&limit=100")
get("gt_stats_1h", f"{GT}/contract_stats?contract={coin}_USDT&interval=1h&limit=72")
get("gt_liq", f"{GT}/liq_orders?contract={coin}_USDT&limit=200")

CG = "https://api.coingecko.com/api/v3"
get("cg_global", f"{CG}/global", 1.5)
if coin == "ZEC":
    get("cg_coin", f"{CG}/coins/zcash?localization=false&tickers=false&community_data=false&developer_data=false&sparkline=false", 1.5)
get("cg_binance_futures", f"{CG}/derivatives/exchanges/binance_futures?include_tickers=unexpired", 1.5)

HL = "https://api.hyperliquid.xyz/info"
get("hl_ctx", HL, data='{"type":"metaAndAssetCtxs"}')
get("hl_book", HL, data=json.dumps({"type": "l2Book", "coin": coin}))
print("done", time.strftime("%Y-%m-%d %H:%M:%S UTC", time.gmtime()))
