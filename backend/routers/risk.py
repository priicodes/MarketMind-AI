from fastapi import APIRouter, HTTPException, Query
from backend.services.risk_service import analyze_risk

router = APIRouter(prefix="/api/risk", tags=["Risk Analytics"])

@router.get("/{symbol}")
def get_risk(
    symbol: str,
    period: str = Query("1y", pattern="^(3mo|6mo|1y|2y|5y)$"),
    benchmark: str = Query("^NSEI")
):
    try:
        return analyze_risk(symbol.strip().upper(), period, benchmark.strip())
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Risk analysis could not be completed: {exc}")
