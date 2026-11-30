from fastapi import APIRouter, HTTPException, Query
from backend.services.signals_service import generate_signal

router=APIRouter(prefix="/api/signals",tags=["AI Research Signals"])

@router.get("/{symbol}")
def get_research_signal(symbol:str, period:str=Query("1y",pattern="^(3mo|6mo|1y|2y|5y)$")):
    try:
        return generate_signal(symbol,period)
    except ValueError as exc:
        raise HTTPException(status_code=404,detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502,detail=f"Signal calculation failed: {exc}")
