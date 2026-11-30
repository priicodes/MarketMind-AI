
from fastapi import APIRouter, HTTPException, Query
import yfinance as yf

from backend.technical_analysis import (
    calculate_indicators,
    get_indicator_records
)
from backend.candlestick_patterns import detect_candlestick_patterns

router = APIRouter(prefix="/api/analysis", tags=["Technical Analysis"])

def fetch_history(symbol: str, period: str, interval: str):
    symbol = symbol.strip().upper()

    if not symbol:
        raise HTTPException(status_code=400, detail="Symbol is required")

    ticker_symbol = symbol if "." in symbol else f"{symbol}.NS"

    try:
        history = yf.Ticker(ticker_symbol).history(
            period=period,
            interval=interval,
            auto_adjust=False
        )

        if history.empty:
            raise HTTPException(
                status_code=404,
                detail=f"No historical data found for {ticker_symbol}"
            )

        required = ["Open", "High", "Low", "Close", "Volume"]
        missing = [column for column in required if column not in history.columns]

        if missing:
            raise HTTPException(
                status_code=502,
                detail=f"Market data is missing columns: {missing}"
            )

        return history, ticker_symbol

    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(
            status_code=502,
            detail=f"Market data retrieval failed: {str(error)}"
        )

def add_frontend_keys(record: dict) -> dict:
    result = dict(record)

    mapping = {
        "SMA_20": "sma_20",
        "SMA_50": "sma_50",
        "SMA_200": "sma_200",
        "EMA_12": "ema_12",
        "EMA_26": "ema_26",
        "RSI_14": "rsi_14",
        "MACD": "macd",
        "MACD_SIGNAL": "macd_signal",
        "MACD_HISTOGRAM": "macd_histogram",
        "BB_UPPER": "bb_upper",
        "BB_MIDDLE": "bb_middle",
        "BB_LOWER": "bb_lower",
        "DAILY_RETURN": "daily_return",
        "VOLUME_SMA_20": "volume_sma_20"
    }

    for frontend_key, backend_key in mapping.items():
        result[frontend_key] = result.get(backend_key)

    return result

@router.get("/technical/{symbol}")
def get_technical_analysis(
    symbol: str,
    period: str = Query("1y"),
    interval: str = Query("1d")
):
    history, ticker_symbol = fetch_history(symbol, period, interval)

    try:
        calculated = calculate_indicators(history)
        records = get_indicator_records(calculated)
        records = [add_frontend_keys(record) for record in records]

        return {
            "symbol": symbol.upper(),
            "provider_symbol": ticker_symbol,
            "source": "Yahoo Finance historical data",
            "period": period,
            "interval": interval,
            "historical": True,
            "record_count": len(records),
            "latest": records[-1] if records else None,
            "records": records
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Technical analysis failed: {str(error)}"
        )

@router.get("/candlesticks/{symbol}")
def get_candlestick_analysis(
    symbol: str,
    period: str = Query("1y")
):
    history, ticker_symbol = fetch_history(
        symbol=symbol,
        period=period,
        interval="1d"
    )

    try:
        detected = detect_candlestick_patterns(history)

        bullish = sum(
            1 for item in detected
            if item["signal"] == "BULLISH"
        )
        bearish = sum(
            1 for item in detected
            if item["signal"] == "BEARISH"
        )
        neutral = sum(
            1 for item in detected
            if item["signal"] == "NEUTRAL"
        )

        return {
            "symbol": symbol.upper(),
            "provider_symbol": ticker_symbol,
            "source": "Yahoo Finance historical OHLC data",
            "period": period,
            "summary": {
                "bullish": bullish,
                "bearish": bearish,
                "neutral": neutral,
                "total": len(detected)
            },
            "patterns": detected
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Candlestick analysis failed: {str(error)}"
        )