"""Historical commodity and forex quotes from Yahoo Finance."""
import yfinance as yf
import pandas as pd

INSTRUMENTS = {
    "GC=F": {"name":"Gold Futures","category":"Precious Metals","unit":"USD / troy oz"},
    "SI=F": {"name":"Silver Futures","category":"Precious Metals","unit":"USD / troy oz"},
    "CL=F": {"name":"WTI Crude Oil","category":"Energy","unit":"USD / barrel"},
    "BZ=F": {"name":"Brent Crude Oil","category":"Energy","unit":"USD / barrel"},
    "USDINR=X": {"name":"US Dollar / Indian Rupee","category":"Forex","unit":"INR per USD"},
    "EURINR=X": {"name":"Euro / Indian Rupee","category":"Forex","unit":"INR per EUR"},
    "EURUSD=X": {"name":"Euro / US Dollar","category":"Forex","unit":"USD per EUR"},
    "GBPUSD=X": {"name":"British Pound / US Dollar","category":"Forex","unit":"USD per GBP"},
    "JPYINR=X": {"name":"Japanese Yen / Indian Rupee","category":"Forex","unit":"INR per JPY"},
}
PERIODS={"5d","1mo","3mo","6mo","1y","2y","5y"}

def _fetch(symbol:str, period:str):
    frame=yf.download(symbol,period=period,interval="1d",auto_adjust=True,progress=False,threads=False)
    if frame is None or frame.empty:
        raise ValueError(f"No historical data is currently available for {symbol}.")
    if isinstance(frame.columns,pd.MultiIndex):
        frame.columns=frame.columns.get_level_values(0)
    if "Close" not in frame:
        raise ValueError(f"Closing-price data is unavailable for {symbol}.")
    return frame.dropna(subset=["Close"])

def get_instrument(symbol:str,period:str="1mo")->dict:
    symbol=symbol.strip().upper()
    if symbol not in INSTRUMENTS:
        raise ValueError(f"Unsupported symbol. Available symbols: {', '.join(INSTRUMENTS)}")
    if period not in PERIODS:
        raise ValueError(f"Unsupported period. Choose from: {', '.join(sorted(PERIODS))}")
    frame=_fetch(symbol,period)
    close=pd.to_numeric(frame["Close"],errors="coerce").dropna()
    if close.empty:
        raise ValueError("No closing prices returned.")
    last=float(close.iloc[-1])
    prev=float(close.iloc[-2]) if len(close)>1 else None
    change=last-prev if prev is not None else None
    change_pct=(change/prev*100) if prev not in (None,0) else None
    meta=INSTRUMENTS[symbol]
    return {
        "symbol":symbol,"name":meta["name"],"category":meta["category"],"unit":meta["unit"],
        "latest_price":last,"previous_close":prev,"change":change,"change_percent":change_pct,
        "history":[{"date":idx.strftime("%Y-%m-%d"),"close":float(value)} for idx,value in close.tail(180).items()],
        "period":period,"source":"Yahoo Finance","data_status":"HISTORICAL",
        "note":"Historical daily data; not an exchange-certified real-time quote."
    }

def get_market_overview(period:str="1mo")->dict:
    if period not in PERIODS:
        raise ValueError(f"Unsupported period. Choose from: {', '.join(sorted(PERIODS))}")
    instruments=[]
    errors=[]
    for symbol in INSTRUMENTS:
        try:
            instruments.append(get_instrument(symbol,period))
        except Exception as exc:
            errors.append({"symbol":symbol,"error":str(exc)})
    return {
        "instruments":instruments,
        "available_count":len(instruments),
        "requested_count":len(INSTRUMENTS),
        "unavailable":errors,
        "period":period,
        "source":"Yahoo Finance",
        "data_status":"HISTORICAL",
        "disclaimer":"Data availability and freshness depend on the provider. This dashboard is for research and education, not trading execution."
    }
