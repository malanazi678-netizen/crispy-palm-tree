---
name: crypto-live-data
description: Live market digest for a USDT perpetual from public exchange data (OKX, Binance spot, Gate, Bitget, Hyperliquid, CoinGecko) with MA7/25/99, RSI, ATR, rejection and support zones with times, taker buy and sell flows, order-book walls, funding, open interest, long/short ratios, liquidations and BTC context. Use when asked to analyze or update a crypto futures coin (for example حلل ZECUSDT فيوتشر or حدّث) and exchange numbers are needed.
---

# crypto-live-data

Two scripts that pull public, key-less market data and print one digest. Built and tested on ZECUSDT.

## Run

Keep downloaded data in its own empty folder, away from the scripts, and run Python with `-I`:

    python3 -I <skill dir>/scripts/fetch.py <new empty data dir> ZEC
    python3 -I <skill dir>/scripts/analyze.py <data dir> - ZEC brief

`fetch.py` saves one JSON file per endpoint (about a minute). `analyze.py` prints eight sections: snapshot per venue, higher timeframes, 5m structure (MA7/25/99, last closed candle against MA7, swing-high rejection zones and swing-low support zones with touch times), taker flows, order-book walls, derivatives (funding, open interest, long/short ratios, liquidations), BTC context, market. Times print in UTC+3.

The second argument of `analyze.py` is an optional JSON file of Binance-perp 5m candles (keys `t0`, `o`, `h`, `l`, `c`, `v`, `asof_ms`); pass `-` when there is none.

## Limits to state in the answer

- Binance futures API answers HTTP 451 from cloud sessions and Bybit 403. Perp candles, flows and walls therefore come from OKX perp, cross-checked against Binance spot (official data host), Gate and Bitget. Do not route around the block.
- If the TradingView connector is available, pull `BINANCE:<COIN>USDT.P` 5m candles with get-ohlcv before anything else: its daily quota is small.
- Venues agreed on ZEC closes within about a dollar, but wick extremes differ by a few dollars. Name the venue for each level.
- For a coin other than ZEC, check the instrument ids and the CoinGecko id in `fetch.py` before trusting the numbers.
- Order-book walls move with price and can be pulled, and taker flow on one venue is not the whole market.

## Rules

- Every figure carries its venue and time. Unknown stays unknown.
- No predictions: conditional scenarios, each with an invalidation level.
- Never ask for API keys and never place orders. Education, not financial advice.
