
from __future__ import annotations

import asyncio
import json
from datetime import datetime, timezone
from typing import Any

import yfinance as yf
from fastapi import APIRouter, HTTPException, Query
from mcp import Client

from backend.services.market_service import (
    get_national_dashboard,
    get_international_dashboard,
)


# =====================================================
# ROUTER CONFIGURATION
# =====================================================

router = APIRouter(tags=["Market Data"])

NSE_MCP_URL = "https://mcp.nseindia.in/cmmkt/mcp"

NSE_DOCUMENTED_DELAY_MINUTES = "1–3"

VALID_PERIODS = {
    "1d", "5d", "1mo", "3mo", "6mo",
    "1y", "2y", "5y", "10y", "ytd", "max"
}

VALID_INTERVALS = {
    "1m", "2m", "5m", "15m", "30m",
    "60m", "90m", "1h", "1d", "5d",
    "1wk", "1mo", "3mo"
}


# =====================================================
# SYMBOL HELPERS
# =====================================================

def normalise_symbol(symbol: str) -> str:
    symbol = symbol.strip().upper()

    if not symbol:
        raise HTTPException(
            status_code=400,
            detail="Stock symbol cannot be empty."
        )

    return symbol.replace(".NS", "").replace(".BO", "")


def yahoo_symbol(symbol: str, exchange: str = "NSE") -> str:
    clean = normalise_symbol(symbol)

    if exchange.upper() == "BSE":
        return f"{clean}.BO"

    if "." in symbol:
        return symbol.upper()

    return f"{clean}.NS"


# =====================================================
# NSE MCP RESPONSE HELPERS
# =====================================================

def content_to_payload(result: Any) -> Any:

    structured = getattr(result, "structured_content", None)

    if structured is not None:
        return structured

    text_parts = []

    for block in getattr(result, "content", []) or []:
        block_text = getattr(block, "text", None)

        if block_text:
            text_parts.append(block_text)

    combined = "\n".join(text_parts).strip()

    if not combined:
        return {
            "message": "NSE MCP returned no data."
        }

    try:
        return json.loads(combined)

    except json.JSONDecodeError:
        return {"text": combined}


def find_value(data: Any, keys: set[str]) -> Any:

    if isinstance(data, dict):

        for key, value in data.items():

            normalised = (
                str(key)
                .lower()
                .replace("_", "")
                .replace(" ", "")
            )

            if normalised in keys and isinstance(
                value, (int, float, str)
            ):
                return value

        for value in data.values():

            found = find_value(value, keys)

            if found is not None:
                return found

    elif isinstance(data, list):

        for item in data:

            found = find_value(item, keys)

            if found is not None:
                return found

    return None


def get_nse_timestamp(payload: Any) -> tuple[Any, Any]:

    stock = {}

    if isinstance(payload, dict):
        stock = payload.get("stock", {}) or {}

    market_timestamp = None
    provider_updated_at = None

    if isinstance(stock, dict):
        market_timestamp = stock.get("latestTimestamp")

    if isinstance(payload, dict):
        provider_updated_at = payload.get("updatedAt")

    if market_timestamp is None:

        market_timestamp = find_value(
            payload,
            {
                "latesttimestamp",
                "lasttradetime",
                "tradetime",
                "timestamp",
                "datetime",
                "asof"
            }
        )

    if provider_updated_at is None:

        provider_updated_at = find_value(
            payload,
            {"updatedat"}
        )

    return market_timestamp, provider_updated_at


# =====================================================
# FETCH NSE QUOTE THROUGH NSE MCP
# =====================================================

async def fetch_nse_quote(symbol: str) -> dict[str, Any]:

    symbol = normalise_symbol(symbol)

    try:

        async with Client(NSE_MCP_URL) as client:

            tools_result = await client.list_tools()

            quote_tool = next(
                (
                    tool for tool in tools_result.tools
                    if tool.name == "cm_get_stock_quote"
                ),
                None
            )

            if quote_tool is None:

                raise HTTPException(
                    status_code=503,
                    detail="NSE MCP stock quote tool was not found."
                )

            result = await client.call_tool(
                "cm_get_stock_quote",
                {"symbol": symbol}
            )

        if getattr(result, "is_error", False):

            raise HTTPException(
                status_code=502,
                detail={
                    "message": "NSE MCP returned an error.",
                    "response": content_to_payload(result)
                }
            )

        payload = content_to_payload(result)

        stock = (
            payload.get("stock", {})
            if isinstance(payload, dict)
            else {}
        )

        market_timestamp, provider_updated_at = (
            get_nse_timestamp(payload)
        )

        price = (
            stock.get("lastTradedPrice")
            if isinstance(stock, dict)
            else None
        )

        if price is None:

            price = find_value(
                payload,
                {
                    "ltp",
                    "lastprice",
                    "lasttradedprice",
                    "price"
                }
            )

        return {
            "exchange": "NSE",
            "symbol": symbol,
            "source": "Official NSE Market Data MCP",
            "price": price,
            "data_timestamp": market_timestamp,
            "provider_updated_at": provider_updated_at,
            "provider_documented_delay_minutes":
                NSE_DOCUMENTED_DELAY_MINUTES,
            "tool_used": "cm_get_stock_quote",
            "raw_data": payload,
            "fetched_at_utc":
                datetime.now(timezone.utc).isoformat()
        }

    except HTTPException:
        raise

    except Exception as error:

        raise HTTPException(
            status_code=502,
            detail=f"NSE quote retrieval failed: {error}"
        )


# =====================================================
# FETCH YAHOO FINANCE HISTORICAL DATA
# =====================================================

def fetch_yahoo_history(
    symbol: str,
    period: str = "1y",
    interval: str = "1d",
    exchange: str = "NSE"
) -> dict[str, Any]:

    ticker_symbol = yahoo_symbol(symbol, exchange)

    ticker = yf.Ticker(ticker_symbol)

    history = ticker.history(
        period=period,
        interval=interval,
        auto_adjust=False,
        prepost=False,
        timeout=25
    )

    if history.empty:

        raise ValueError(
            f"No historical data returned for {ticker_symbol}. "
            "Check the symbol, period, or interval."
        )

    history = history.dropna(
        subset=["Open", "High", "Low", "Close"]
    )

    if history.empty:

        raise ValueError(
            f"No usable OHLC records returned for {ticker_symbol}."
        )

    records = []

    for timestamp, row in history.iterrows():

        volume = row.get("Volume", 0)

        records.append({
            "date": timestamp.isoformat(),
            "open": round(float(row["Open"]), 2),
            "high": round(float(row["High"]), 2),
            "low": round(float(row["Low"]), 2),
            "close": round(float(row["Close"]), 2),
            "volume": (
                int(volume)
                if volume is not None and str(volume) != "nan"
                else 0
            )
        })

    latest = history.iloc[-1]

    previous = (
        history.iloc[-2]
        if len(history) > 1
        else None
    )

    latest_close = float(latest["Close"])

    change = (
        latest_close - float(previous["Close"])
        if previous is not None
        else 0.0
    )

    change_percent = (
        (change / float(previous["Close"])) * 100
        if previous is not None
        and float(previous["Close"]) != 0
        else 0.0
    )

    return {
        "provider_symbol": ticker_symbol,
        "currency": (
            "INR"
            if exchange.upper() in ("NSE", "BSE")
            else None
        ),
        "period": period,
        "interval": interval,
        "latest_price": round(latest_close, 2),
        "historical_close": round(latest_close, 2),
        "change": round(change, 2),
        "change_percent": round(change_percent, 2),
        "latest_date": history.index[-1].isoformat(),
        "records": records,
        "record_count": len(records)
    }


# =====================================================
# NSE MCP TOOLS DISCOVERY
# =====================================================

@router.get("/api/market-data/nse/tools")
async def discover_nse_tools():

    try:

        async with Client(NSE_MCP_URL) as client:
            result = await client.list_tools()

        tools = []

        for tool in result.tools:

            schema = getattr(
                tool,
                "input_schema",
                getattr(tool, "inputSchema", {})
            )

            tools.append({
                "name": tool.name,
                "description": tool.description,
                "input_schema": schema
            })

        return {
            "exchange": "NSE",
            "server": NSE_MCP_URL,
            "connection": "successful",
            "tools_count": len(tools),
            "tools": tools
        }

    except Exception as error:

        raise HTTPException(
            status_code=502,
            detail=f"Could not connect to NSE MCP: {error}"
        )


# =====================================================
# NSE LIVE QUOTE
# =====================================================

@router.get("/api/market-data/nse/{symbol}")
async def get_nse_live_quote(symbol: str):

    return await fetch_nse_quote(symbol)


# =====================================================
# BSE QUOTE
# =====================================================

@router.get("/api/market-data/bse/{symbol}")
async def get_bse_quote(symbol: str):

    clean_symbol = normalise_symbol(symbol)

    try:

        data = await asyncio.to_thread(
            fetch_yahoo_history,
            clean_symbol,
            "1d",
            "1m",
            "BSE"
        )

        return {
            "exchange": "BSE",
            "symbol": clean_symbol,
            "source": "Yahoo Finance",
            "data_status": "Yahoo historical/intraday data",
            **data,
            "fetched_at_utc":
                datetime.now(timezone.utc).isoformat()
        }

    except Exception as error:

        raise HTTPException(
            status_code=502,
            detail=f"BSE data retrieval failed: {error}"
        )


# =====================================================
# INDIVIDUAL STOCK DATA
# =====================================================

@router.get("/api/markets/stock/{symbol}")
async def get_stock_data(
    symbol: str,
    period: str = Query("1y"),
    interval: str = Query("1d")
):

    clean_symbol = normalise_symbol(symbol)

    if period not in VALID_PERIODS:

        raise HTTPException(
            status_code=400,
            detail=f"Invalid period: {period}"
        )

    if interval not in VALID_INTERVALS:

        raise HTTPException(
            status_code=400,
            detail=f"Invalid interval: {interval}"
        )

    if interval in {
        "1m", "2m", "5m", "15m", "30m", "90m"
    }:

        if period not in {"1d", "5d", "1mo"}:

            raise HTTPException(
                status_code=400,
                detail=(
                    "Yahoo Finance restricts intraday history. "
                    "Use 1d, 5d, or 1mo for these intervals."
                )
            )

    try:

        historical = await asyncio.to_thread(
            fetch_yahoo_history,
            clean_symbol,
            period,
            interval,
            "NSE"
        )

    except Exception as error:

        raise HTTPException(
            status_code=502,
            detail=f"Yahoo historical data failed: {error}"
        )

    nse_quote = None
    nse_error = None

    try:

        nse_quote = await fetch_nse_quote(clean_symbol)

    except Exception as error:

        nse_error = str(error)

    latest_price = historical["latest_price"]
    change = historical["change"]
    change_percent = historical["change_percent"]

    if nse_quote and nse_quote.get("price") is not None:

        latest_price = float(nse_quote["price"])

        raw = nse_quote.get("raw_data") or {}

        stock = (
            raw.get("stock", {})
            if isinstance(raw, dict)
            else {}
        )

        if isinstance(stock, dict):

            if stock.get("change") is not None:
                change = float(stock["change"])

            if stock.get("perChange") is not None:
                change_percent = float(stock["perChange"])

    return {
        "symbol": clean_symbol,
        "exchange": "NSE",
        "provider_symbol": historical["provider_symbol"],
        "source": (
            "NSE MCP + Yahoo Finance historical data"
            if nse_quote
            else "Yahoo Finance historical data"
        ),
        "data_status": (
            "NSE quote with Yahoo historical data"
            if nse_quote
            else "Yahoo historical data; NSE quote unavailable"
        ),
        "currency": historical["currency"],
        "period": period,
        "interval": interval,
        "latest_price": round(latest_price, 2),
        "historical_close": historical["historical_close"],
        "change": round(change, 2),
        "change_percent": round(change_percent, 2),
        "latest_date": historical["latest_date"],
        "records": historical["records"],
        "record_count": historical["record_count"],
        "nse_quote": nse_quote,
        "nse_error": nse_error,
        "fetched_at_utc":
            datetime.now(timezone.utc).isoformat(),
        "note": (
            "NSE MCP is preferred for the current NSE quote. "
            "Yahoo Finance supplies historical OHLCV records. "
            "Check data_timestamp to assess quote freshness."
        )
    }


# =====================================================
# MARKET DATA PROVIDER STATUS
# =====================================================

@router.get("/api/market-data/status")
async def market_data_status():

    return {
        "status": "online",
        "providers": {
            "nse_mcp": NSE_MCP_URL,
            "yahoo_finance": "yfinance"
        },
        "nse_quote_delay_documentation":
            NSE_DOCUMENTED_DELAY_MINUTES,
        "checked_at_utc":
            datetime.now(timezone.utc).isoformat()
    }


# =====================================================
# NATIONAL MARKET DASHBOARD
# =====================================================

@router.get("/api/markets/national")
async def national_market_dashboard(
    period: str = Query("1mo")
):

    if period not in VALID_PERIODS:

        raise HTTPException(
            status_code=400,
            detail="Invalid period"
        )

    try:

        return await asyncio.to_thread(
            get_national_dashboard,
            period
        )

    except Exception as error:

        raise HTTPException(
            status_code=502,
            detail=f"National dashboard data error: {error}"
        )


# =====================================================
# INTERNATIONAL MARKET DASHBOARD
# =====================================================

@router.get("/api/markets/international")
async def international_market_dashboard(
    period: str = Query("1mo")
):

    if period not in VALID_PERIODS:

        raise HTTPException(
            status_code=400,
            detail="Invalid period"
        )

    try:

        return await asyncio.to_thread(
            get_international_dashboard,
            period
        )

    except Exception as error:

        raise HTTPException(
            status_code=502,
            detail=f"International dashboard data error: {error}"
        )
