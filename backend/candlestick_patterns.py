
import pandas as pd


def detect_candlestick_patterns(history: pd.DataFrame):
    df = history.copy()

    results = []

    for i in range(len(df)):
        row = df.iloc[i]

        open_price = float(row["Open"])
        high = float(row["High"])
        low = float(row["Low"])
        close = float(row["Close"])

        body = abs(close - open_price)
        candle_range = max(high - low, 0.000001)

        upper_shadow = high - max(open_price, close)
        lower_shadow = min(open_price, close) - low

        bullish = close > open_price
        bearish = close < open_price

        previous = df.iloc[i - 1] if i >= 1 else None
        two_previous = df.iloc[i - 2] if i >= 2 else None

        patterns = []

        # Doji
        if body <= candle_range * 0.10:
            patterns.append({
                "name": "Doji",
                "signal": "NEUTRAL"
            })

        # Hammer
        if (
            lower_shadow >= body * 2
            and upper_shadow <= candle_range * 0.15
            and body <= candle_range * 0.35
        ):
            patterns.append({
                "name": "Hammer",
                "signal": "BULLISH"
            })

        # Shooting Star
        if (
            upper_shadow >= body * 2
            and lower_shadow <= candle_range * 0.15
            and body <= candle_range * 0.35
        ):
            patterns.append({
                "name": "Shooting Star",
                "signal": "BEARISH"
            })

        # Engulfing patterns
        if previous is not None:
            prev_open = float(previous["Open"])
            prev_close = float(previous["Close"])

            previous_bearish = prev_close < prev_open
            previous_bullish = prev_close > prev_open

            if (
                previous_bearish
                and bullish
                and open_price <= prev_close
                and close >= prev_open
            ):
                patterns.append({
                    "name": "Bullish Engulfing",
                    "signal": "BULLISH"
                })

            if (
                previous_bullish
                and bearish
                and open_price >= prev_close
                and close <= prev_open
            ):
                patterns.append({
                    "name": "Bearish Engulfing",
                    "signal": "BEARISH"
                })

        # Three-candle patterns
        if previous is not None and two_previous is not None:
            first_open = float(two_previous["Open"])
            first_close = float(two_previous["Close"])

            middle_open = float(previous["Open"])
            middle_close = float(previous["Close"])

            first_body = abs(first_close - first_open)
            middle_body = abs(middle_close - middle_open)

            first_bearish = first_close < first_open
            first_bullish = first_close > first_open

            middle_small = (
                middle_body < first_body * 0.5
            )

            first_midpoint = (first_open + first_close) / 2

            if (
                first_bearish
                and middle_small
                and bullish
                and close > first_midpoint
            ):
                patterns.append({
                    "name": "Morning Star",
                    "signal": "BULLISH"
                })

            if (
                first_bullish
                and middle_small
                and bearish
                and close < first_midpoint
            ):
                patterns.append({
                    "name": "Evening Star",
                    "signal": "BEARISH"
                })

        for pattern in patterns:
            results.append({
                "date": df.index[i].strftime("%Y-%m-%d"),
                "name": pattern["name"],
                "signal": pattern["signal"],
                "close": round(close, 2)
            })

    return results
