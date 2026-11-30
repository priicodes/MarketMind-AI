"""Company comparison using historical prices and optional provider fundamentals."""
import yfinance as yf
import pandas as pd
import numpy as np

def _history(symbol: str, period: str):
    data=yf.download(symbol,period=period,interval="1d",auto_adjust=True,progress=False,threads=False)
    if data is None or data.empty:
        raise ValueError(f"No historical price data for {symbol}.")
    if isinstance(data.columns,pd.MultiIndex):
        data.columns=data.columns.get_level_values(0)
    if "Close" not in data:
        raise ValueError(f"Closing prices unavailable for {symbol}.")
    return pd.to_numeric(data["Close"],errors="coerce").dropna()

def compare_companies(symbols, period="6mo"):
    cleaned=[]
    for symbol in symbols:
        s=str(symbol).strip().upper()
        if s and s not in cleaned:
            cleaned.append(s)
    if len(cleaned)<2:
        raise ValueError("Enter at least two different stock symbols.")
    if len(cleaned)>6:
        raise ValueError("Compare up to six companies at a time.")
    if period not in {"1mo","3mo","6mo","1y","2y","5y"}:
        raise ValueError("Choose a supported period: 1mo, 3mo, 6mo, 1y, 2y or 5y.")
    results=[]
    for symbol in cleaned:
        close=_history(symbol,period)
        if len(close)<2:
            continue
        returns=close.pct_change().dropna()
        first=float(close.iloc[0]); last=float(close.iloc[-1])
        growth=(close/first-1)*100 if first else close*0
        wealth=(1+returns).cumprod()
        drawdown=wealth/wealth.cummax()-1
        results.append({
            "symbol":symbol,
            "latest_price":last,
            "period_return_percent":float((last/first-1)*100) if first else None,
            "annualized_volatility_percent":float(returns.std()*np.sqrt(252)*100) if len(returns)>1 else None,
            "maximum_drawdown_percent":float(drawdown.min()*100) if len(drawdown) else None,
            "observations":int(len(close)),
            "history":[{"date":idx.strftime("%Y-%m-%d"),"normalized_return_percent":float(val)} for idx,val in growth.items()],
            "data_status":"HISTORICAL"
        })
    if len(results)<2:
        raise ValueError("The provider returned usable data for fewer than two symbols.")
    return {
        "period":period,"companies":results,
        "source":"Yahoo Finance",
        "data_status":"HISTORICAL",
        "note":"Returns are normalized from each symbol's first available close in the selected period. Historical comparison is not a forecast."
    }
