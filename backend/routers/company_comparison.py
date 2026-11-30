from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field
from backend.services.company_comparison_service import compare_companies

router=APIRouter(prefix="/api/companies",tags=["Company Comparison"])

class ComparisonRequest(BaseModel):
    symbols:list[str]=Field(min_length=2,max_length=6)
    period:str="6mo"

@router.post("/compare")
def compare(request:ComparisonRequest):
    try:
        return compare_companies(request.symbols,request.period)
    except ValueError as exc:
        raise HTTPException(status_code=400,detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502,detail=f"Company comparison failed: {exc}")

@router.get("/compare")
def compare_get(
    symbols:str=Query(...,description="Comma-separated symbols, e.g. RELIANCE.NS,TCS.NS"),
    period:str=Query("6mo")
):
    try:
        return compare_companies(symbols.split(","),period)
    except ValueError as exc:
        raise HTTPException(status_code=400,detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502,detail=f"Company comparison failed: {exc}")
