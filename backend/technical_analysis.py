
import pandas as pd
import numpy as np


def calculate_indicators(history: pd.DataFrame) -> pd.DataFrame:
    """Calculate traditional technical indicators from OHLCV data."""

    df = history.copy()

    df["SMA_20"] = df["Close"].rolling(window=20).mean()
    df["SMA_50"] = df["Close"].rolling(window=50).mean()
    df["SMA_200"] = df["Close"].rolling(window=200).mean()

    df["EMA_12"] = df["Close"].ewm(
        span=12, adjust=False
    ).mean()

    df["EMA_26"] = df["Close"].ewm(
        span=26, adjust=False
    ).mean()

    # RSI
    delta = df["Close"].diff()

    gain = delta.clip(lower=0)
    loss = -delta.clip(upper=0)

    avg_gain = gain.ewm(
        alpha=1 / 14, min_periods=14, adjust=False
    ).mean()

    avg_loss = loss.ewm(
        alpha=1 / 14, min_periods=14, adjust=False
    ).mean()

    rs = avg_gain / avg_loss.replace(0, np.nan)
    df["RSI_14"] = 100 - (100 / (1 + rs))

    df.loc[
        (avg_loss == 0) & (avg_gain > 0), "RSI_14"
    ] = 100

    df.loc[
        (avg_gain == 0) & (avg_loss > 0), "RSI_14"
    ] = 0

    df.loc[
        (avg_gain == 0) & (avg_loss == 0), "RSI_14"
    ] = 50

    # MACD
    df["MACD"] = df["EMA_12"] - df["EMA_26"]

    df["MACD_SIGNAL"] = df["MACD"].ewm(
        span=9, adjust=False
    ).mean()

    df["MACD_HISTOGRAM"] = (
        df["MACD"] - df["MACD_SIGNAL"]
    )

    # Bollinger Bands
    rolling_mean = df["Close"].rolling(window=20).mean()
    rolling_std = df["Close"].rolling(window=20).std()

    df["BB_MIDDLE"] = rolling_mean
    df["BB_UPPER"] = rolling_mean + (2 * rolling_std)
    df["BB_LOWER"] = rolling_mean - (2 * rolling_std)

    # Daily returns
    df["DAILY_RETURN"] = df["Close"].pct_change() * 100

    # Volume moving average
    df["VOLUME_SMA_20"] = df["Volume"].rolling(
        window=20
    ).mean()

    return df


def clean_number(value):
    if pd.isna(value) or not np.isfinite(value):
        return None

    return round(float(value), 4)


def get_indicator_records(df: pd.DataFrame):
    records = []

    for date, row in df.iterrows():
        records.append({
            "date": date.strftime("%Y-%m-%d"),
            "open": clean_number(row["Open"]),
            "high": clean_number(row["High"]),
            "low": clean_number(row["Low"]),
            "close": clean_number(row["Close"]),
            "volume": int(row["Volume"]),
            "sma_20": clean_number(row["SMA_20"]),
            "sma_50": clean_number(row["SMA_50"]),
            "sma_200": clean_number(row["SMA_200"]),
            "ema_12": clean_number(row["EMA_12"]),
            "ema_26": clean_number(row["EMA_26"]),
            "rsi_14": clean_number(row["RSI_14"]),
            "macd": clean_number(row["MACD"]),
            "macd_signal": clean_number(row["MACD_SIGNAL"]),
            "macd_histogram": clean_number(row["MACD_HISTOGRAM"]),
            "bb_upper": clean_number(row["BB_UPPER"]),
            "bb_middle": clean_number(row["BB_MIDDLE"]),
            "bb_lower": clean_number(row["BB_LOWER"]),
            "daily_return": clean_number(row["DAILY_RETURN"]),
            "volume_sma_20": clean_number(row["VOLUME_SMA_20"])
        })

    return records
