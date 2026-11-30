
from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from typing import Any

import pandas as pd
import yfinance as yf


# =====================================================
# SUPPORTED PERIODS
# =====================================================

VALID_PERIODS = {
    "5d",
    "1mo",
    "3mo",
    "6mo",
    "1y",
    "2y",
    "5y",
    "10y",
    "ytd",
    "max",
}


# =====================================================
# INDIAN MARKET INDICES
# =====================================================

INDIAN_INDICES = [
    ("NIFTY50", "NIFTY 50", "^NSEI"),
    ("SENSEX", "SENSEX", "^BSESN"),
    ("BANKNIFTY", "BANK NIFTY", "^NSEBANK"),
]


# =====================================================
# INTERNATIONAL MARKET INDICES
# =====================================================

INTERNATIONAL_INDICES = [
    ("SP500", "S&P 500", "^GSPC"),
    ("NASDAQ", "NASDAQ Composite", "^IXIC"),
    ("DOW", "Dow Jones", "^DJI"),
    ("FTSE", "FTSE 100", "^FTSE"),
    ("DAX", "DAX", "^GDAXI"),
    ("NIKKEI", "Nikkei 225", "^N225"),
]


# =====================================================
# INDIAN STOCKS
# =====================================================

INDIAN_STOCKS = [
    ("RELIANCE", "Reliance Industries", "RELIANCE.NS"),
    ("TCS", "Tata Consultancy Services", "TCS.NS"),
    ("HDFCBANK", "HDFC Bank", "HDFCBANK.NS"),
    ("ICICIBANK", "ICICI Bank", "ICICIBANK.NS"),
    ("INFY", "Infosys", "INFY.NS"),
    ("ITC", "ITC", "ITC.NS"),
    ("SBIN", "State Bank of India", "SBIN.NS"),
    ("BHARTIARTL", "Bharti Airtel", "BHARTIARTL.NS"),
    ("LT", "Larsen & Toubro", "LT.NS"),
    ("WIPRO", "Wipro", "WIPRO.NS"),
]


# =====================================================
# INTERNATIONAL STOCKS
# =====================================================

INTERNATIONAL_STOCKS = [
    ("AAPL", "Apple", "AAPL"),
    ("MSFT", "Microsoft", "MSFT"),
    ("GOOGL", "Alphabet", "GOOGL"),
    ("AMZN", "Amazon", "AMZN"),
    ("NVDA", "NVIDIA", "NVDA"),
    ("META", "Meta Platforms", "META"),
    ("TSLA", "Tesla", "TSLA"),
    ("JPM", "JPMorgan Chase", "JPM"),
]


# =====================================================
# FETCH HISTORICAL DATA FOR ONE SYMBOL
# =====================================================

def fetch_history(
    symbol: str,
    period: str
) -> dict[str, Any] | None:

    try:

        ticker = yf.Ticker(symbol)

        history = ticker.history(
            period=period,
            interval="1d",
            auto_adjust=False,
            prepost=False,
            timeout=20,
        )

        if history.empty:
            print(f"No historical data available for {symbol}")
            return None

        history = history.dropna(
            subset=["Open", "High", "Low", "Close"]
        )

        if history.empty:
            return None

        records = []

        for timestamp, row in history.iterrows():

            volume = row.get("Volume", 0)

            if pd.isna(volume):
                volume = 0

            records.append({
                "date": timestamp.isoformat(),
                "open": round(float(row["Open"]), 2),
                "high": round(float(row["High"]), 2),
                "low": round(float(row["Low"]), 2),
                "close": round(float(row["Close"]), 2),
                "volume": int(volume),
            })

        latest = float(history["Close"].iloc[-1])

        previous = (
            float(history["Close"].iloc[-2])
            if len(history) > 1
            else latest
        )

        change = latest - previous

        change_percent = (
            (change / previous) * 100
            if previous != 0
            else 0.0
        )

        return {
            "price": round(latest, 2),
            "change": round(change, 2),
            "change_percent": round(change_percent, 2),
            "latest_date": history.index[-1].isoformat(),
            "records": records,
        }

    except Exception as error:

        print(
            f"Market data error for {symbol}: {error}"
        )

        return None


# =====================================================
# FETCH MULTIPLE SYMBOLS CONCURRENTLY
# =====================================================

def fetch_many(
    items: list[tuple[str, str, str]],
    period: str
) -> dict[str, Any]:

    results = {}

    with ThreadPoolExecutor(max_workers=8) as executor:

        futures = {
            executor.submit(
                fetch_history,
                provider_symbol,
                period
            ): key

            for key, name, provider_symbol in items
        }

        for future in as_completed(futures):

            key = futures[future]

            try:

                results[key] = future.result()

            except Exception as error:

                print(
                    f"Failed to fetch {key}: {error}"
                )

                results[key] = None

    return results


# =====================================================
# BUILD MARKET DASHBOARD
# =====================================================

def build_dashboard(
    market: str,
    period: str
) -> dict[str, Any]:

    if period not in VALID_PERIODS:

        raise ValueError(
            f"Unsupported period: {period}"
        )

    # -------------------------------------------------
    # SELECT MARKET
    # -------------------------------------------------

    if market == "national":

        indices_config = INDIAN_INDICES
        stocks_config = INDIAN_STOCKS

        currency = "INR"

        exchanges = [
            "NSE",
            "BSE",
        ]

    elif market == "international":

        indices_config = INTERNATIONAL_INDICES
        stocks_config = INTERNATIONAL_STOCKS

        currency = "USD / Local Currency"

        exchanges = [
            "NYSE",
            "NASDAQ",
            "LSE",
            "DAX",
            "Nikkei",
        ]

    else:

        raise ValueError(
            f"Unsupported market: {market}"
        )

    # -------------------------------------------------
    # FETCH ALL MARKET DATA
    # -------------------------------------------------

    all_items = (
        indices_config + stocks_config
    )

    fetched = fetch_many(
        all_items,
        period
    )

    # -------------------------------------------------
    # PROCESS MARKET INDICES
    # -------------------------------------------------

    indices = []

    index_history = {}

    for key, name, provider_symbol in indices_config:

        result = fetched.get(key)

        if result:

            indices.append({
                "symbol": key,
                "name": name,
                "price": result["price"],
                "change": result["change"],
                "change_percent": result["change_percent"],
                "latest_date": result["latest_date"],
                "status": "historical",
            })

            index_history[key] = result["records"]

        else:

            indices.append({
                "symbol": key,
                "name": name,
                "status": "unavailable",
                "message": (
                    "Historical data unavailable "
                    "from Yahoo Finance"
                ),
            })

            index_history[key] = []

    # -------------------------------------------------
    # PROCESS STOCK DATA
    # -------------------------------------------------

    stocks = []

    for symbol, name, provider_symbol in stocks_config:

        result = fetched.get(symbol)

        if not result:
            continue

        stocks.append({
            "symbol": symbol,
            "name": name,
            "price": result["price"],
            "change": result["change"],
            "change_percent": result["change_percent"],
            "latest_date": result["latest_date"],
        })

    # -------------------------------------------------
    # TOP GAINERS
    # -------------------------------------------------

    top_gainers = sorted(
        [
            stock
            for stock in stocks
            if stock["change_percent"] > 0
        ],
        key=lambda stock: stock["change_percent"],
        reverse=True,
    )[:5]

    # -------------------------------------------------
    # TOP LOSERS
    # -------------------------------------------------

    top_losers = sorted(
        [
            stock
            for stock in stocks
            if stock["change_percent"] < 0
        ],
        key=lambda stock: stock["change_percent"],
    )[:5]

    # -------------------------------------------------
    # FINAL DASHBOARD RESPONSE
    # -------------------------------------------------

    return {

        "market": market,

        "source": "Yahoo Finance historical OHLC data",

        "data_status": (
            "Historical data; not guaranteed real-time"
        ),

        "currency": currency,

        "period": period,

        "indices": indices,

        "index_history": index_history,

        "stocks": stocks,

        "top_gainers": top_gainers,

        "top_losers": top_losers,

        "watchlist_count": len(stocks),

        "watchlist_note": (
            "Gainers and losers are calculated from "
            "the displayed watchlist, not the complete exchange."
        ),

        "exchanges": exchanges,

        "fetched_at_utc": (
            datetime.now(timezone.utc).isoformat()
        ),
    }


# =====================================================
# NATIONAL DASHBOARD SERVICE
# =====================================================

def get_national_dashboard(
    period: str = "1mo"
) -> dict[str, Any]:

    return build_dashboard(
        market="national",
        period=period
    )


# =====================================================
# INTERNATIONAL DASHBOARD SERVICE
# =====================================================

def get_international_dashboard(
    period: str = "1mo"
) -> dict[str, Any]:

    return build_dashboard(
        market="international",
        period=period
    )
