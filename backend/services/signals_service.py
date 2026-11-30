"""Transparent rule-based research signals from historical market data."""
import yfinance as yf
import pandas as pd

def generate_signal(symbol: str, period: str = "1y") -> dict:
    symbol=symbol.strip().upper()
    if not symbol:
        raise ValueError("Enter a stock symbol.")
    df=yf.download(symbol, period=period, interval="1d", auto_adjust=True, progress=False, threads=False)
    if df is None or df.empty:
        raise ValueError(f"No historical data available for {symbol}.")
    if isinstance(df.columns,pd.MultiIndex):
        df.columns=df.columns.get_level_values(0)
    close=pd.to_numeric(df["Close"],errors="coerce").dropna()
    if len(close)<30:
        raise ValueError("At least 30 daily closing prices are required.")
    sma20=close.rolling(20).mean()
    sma50=close.rolling(50).mean()
    ema12=close.ewm(span=12,adjust=False).mean()
    ema26=close.ewm(span=26,adjust=False).mean()
    macd=ema12-ema26
    signal_line=macd.ewm(span=9,adjust=False).mean()
    delta=close.diff()
    gain=delta.clip(lower=0).rolling(14).mean()
    loss=-delta.clip(upper=0).rolling(14).mean()
    rs=gain/loss.replace(0,float("nan"))
    rsi=100-(100/(1+rs))
    latest=float(close.iloc[-1])
    score=0
    reasons=[]
    if pd.notna(sma20.iloc[-1]) and latest>sma20.iloc[-1]:
        score+=1; reasons.append("Price is above the 20-day moving average.")
    else: reasons.append("Price is below the 20-day moving average.")
    if pd.notna(sma50.iloc[-1]) and latest>sma50.iloc[-1]:
        score+=1; reasons.append("Price is above the 50-day moving average.")
    else: reasons.append("Price is below the 50-day moving average.")
    if macd.iloc[-1]>signal_line.iloc[-1]:
        score+=1; reasons.append("MACD is above its signal line.")
    else: reasons.append("MACD is below its signal line.")
    r=float(rsi.iloc[-1]) if pd.notna(rsi.iloc[-1]) else 50.0
    if 50<=r<70:
        score+=1; reasons.append("RSI indicates positive momentum without entering the overbought zone.")
    elif r>=70:
        reasons.append("RSI is elevated; momentum may be overextended.")
    elif r<30:
        reasons.append("RSI is below 30; price may be oversold.")
    else:
        reasons.append("RSI momentum is below the 50 midpoint.")
    classification="BUY WATCH" if score>=3 else ("HOLD" if score==2 else "SELL-AVOID")
    confidence=round(abs(score-2)*25+50)
    return {
      "symbol":symbol,"classification":classification,"score":score,"maximum_score":4,
      "confidence_indicator_percent":confidence,"latest_price":latest,
      "sma_20":float(sma20.iloc[-1]) if pd.notna(sma20.iloc[-1]) else None,
      "sma_50":float(sma50.iloc[-1]) if pd.notna(sma50.iloc[-1]) else None,
      "rsi_14":r,"macd":float(macd.iloc[-1]),"macd_signal":float(signal_line.iloc[-1]),
      "daily_change_percent":float(close.pct_change().iloc[-1]*100),
      "reasons":reasons,"period":period,"source":"Yahoo Finance",
      "data_status":"HISTORICAL",
      "method":"Transparent four-rule technical scoring; no transformer or generative model.",
      "disclaimer":"Educational research classification only. Not financial advice, a guaranteed prediction, or an instruction to trade."
    }
