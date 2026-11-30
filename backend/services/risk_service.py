"""Historical risk metrics for MarketMind AI. No investment advice or trade execution."""
import numpy as np
import pandas as pd
import yfinance as yf

def _download(symbol: str, period: str) -> pd.DataFrame:
    frame = yf.download(symbol, period=period, interval="1d", auto_adjust=True, progress=False, threads=False)
    if frame is None or frame.empty:
        raise ValueError(f"No historical price data available for {symbol}.")
    if isinstance(frame.columns, pd.MultiIndex):
        frame.columns = frame.columns.get_level_values(0)
    if "Close" not in frame:
        raise ValueError(f"Closing-price data is unavailable for {symbol}.")
    return frame.dropna(subset=["Close"])

def _metrics(prices: pd.Series) -> dict:
    prices = pd.to_numeric(prices, errors="coerce").dropna()
    returns = prices.pct_change().dropna()
    if len(returns) < 10:
        raise ValueError("At least 10 daily return observations are required.")
    daily_vol = float(returns.std())
    annual_vol = daily_vol * np.sqrt(252)
    wealth = (1 + returns).cumprod()
    drawdown = wealth / wealth.cummax() - 1
    var95 = float(np.percentile(returns, 5))
    cvar95 = float(returns[returns <= var95].mean()) if (returns <= var95).any() else var95
    latest = float(prices.iloc[-1])
    first = float(prices.iloc[0])
    total_return = (latest / first - 1) * 100 if first else 0.0
    if annual_vol < 0.15:
        level = "Low"
    elif annual_vol < 0.25:
        level = "Moderate"
    elif annual_vol < 0.40:
        level = "High"
    else:
        level = "Very High"
    return {
        "observations": int(len(returns)),
        "latest_price": latest,
        "total_return_percent": total_return,
        "daily_volatility_percent": daily_vol * 100,
        "annualized_volatility_percent": annual_vol * 100,
        "maximum_drawdown_percent": float(drawdown.min() * 100),
        "var_95_daily_percent": var95 * 100,
        "cvar_95_daily_percent": cvar95 * 100,
        "risk_level": level,
        "returns": [{"date": str(idx.date()), "return_percent": float(val * 100)} for idx, val in returns.tail(60).items()]
    }

def analyze_risk(symbol: str, period: str = "1y", benchmark: str = "^NSEI") -> dict:
    stock_frame = _download(symbol, period)
    result = _metrics(stock_frame["Close"])
    benchmark_beta = None
    beta_note = "Beta unavailable: benchmark data could not be aligned."
    try:
        benchmark_frame = _download(benchmark, period)
        stock_returns = stock_frame["Close"].pct_change().dropna()
        benchmark_returns = benchmark_frame["Close"].pct_change().dropna()
        aligned = pd.concat([stock_returns.rename("stock"), benchmark_returns.rename("benchmark")], axis=1).dropna()
        if len(aligned) >= 10 and float(aligned["benchmark"].var()) > 0:
            benchmark_beta = float(aligned["stock"].cov(aligned["benchmark"]) / aligned["benchmark"].var())
            beta_note = f"Beta calculated against {benchmark} using {len(aligned)} aligned daily observations."
    except Exception:
        pass
    result.update({
        "symbol": symbol.upper(),
        "benchmark": benchmark,
        "beta": benchmark_beta,
        "beta_note": beta_note,
        "source": "Yahoo Finance",
        "data_status": "HISTORICAL",
        "period": period,
        "disclaimer": "Historical statistical estimates only; not a prediction, personalized financial advice, or a trading recommendation."
    })
    return result
