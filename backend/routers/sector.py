from fastapi import APIRouter, HTTPException, Query
from backend.services.sector_service import get_sector_performance

router=APIRouter(prefix="/api/sectors",tags=["Sector Analysis"])

@router.get("/")
def sectors(period:str=Query("6mo",pattern="^(1mo|3mo|6mo|1y|2y|5y)$")):
    try:
        return get_sector_performance(period)
    except ValueError as exc:
        raise HTTPException(status_code=400,detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502,detail=f"Sector analysis unavailable: {exc}")
