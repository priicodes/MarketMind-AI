"""Sector performance using Yahoo Finance index history where symbols are available."""
import yfinance as yf
import pandas as pd

SECTORS={
 "NIFTY IT":{"symbol":"^CNXIT","description":"Nifty IT sector index"},
 "NIFTY BANK":{"symbol":"^NSEBANK","description":"Nifty Bank index"},
 "NIFTY AUTO":{"symbol":"^CNXAUTO","description":"Nifty Auto index"},
 "NIFTY PHARMA":{"symbol":"^CNXPHARMA","description":"Nifty Pharma index"},
 "NIFTY FMCG":{"symbol":"^CNXFMCG","description":"Nifty FMCG index"},
 "NIFTY METAL":{"symbol":"^CNXMETAL","description":"Nifty Metal index"},
 "NIFTY REALTY":{"symbol":"^CNXREALTY","description":"Nifty Realty index"},
 "NIFTY ENERGY":{"symbol":"^CNXENERGY","description":"Nifty Energy index"},
}
def get_sector_performance(period="6mo"):
    if period not in {"1mo","3mo","6mo","1y","2y","5y"}:
        raise ValueError("Choose 1mo, 3mo, 6mo, 1y, 2y or 5y.")
    results=[]; unavailable=[]
    for name,meta in SECTORS.items():
        try:
            frame=yf.download(meta["symbol"],period=period,interval="1d",auto_adjust=True,progress=False,threads=False)
            if frame is None or frame.empty:
                raise ValueError("No historical data returned.")
            if isinstance(frame.columns,pd.MultiIndex):
                frame.columns=frame.columns.get_level_values(0)
            close=pd.to_numeric(frame["Close"],errors="coerce").dropna()
            if len(close)<2: raise ValueError("Insufficient observations.")
            first=float(close.iloc[0]); last=float(close.iloc[-1])
            results.append({
                "sector":name,"symbol":meta["symbol"],"description":meta["description"],
                "latest_value":last,"period_return_percent":(last/first-1)*100 if first else None,
                "data_points":int(len(close)),"data_status":"HISTORICAL",
                "history":[{"date":i.strftime("%Y-%m-%d"),"value":float(v)} for i,v in close.tail(120).items()]
            })
        except Exception as exc:
            unavailable.append({"sector":name,"symbol":meta["symbol"],"reason":str(exc)})
    results.sort(key=lambda x:x["period_return_percent"] if x["period_return_percent"] is not None else -999,reverse=True)
    return {"period":period,"sectors":results,"unavailable":unavailable,"source":"Yahoo Finance",
            "data_status":"HISTORICAL",
            "note":"Sector indices are used as proxies for sector performance. Availability depends on the upstream data provider; this is not a constituent-level breadth analysis."}
