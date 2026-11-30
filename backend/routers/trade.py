from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from backend.services.trade_service import analyze_trade_records

router = APIRouter(
    prefix="/api/trade",
    tags=["Import Export Intelligence"]
)


class TradeRecord(BaseModel):
    country: str
    commodity: str
    flow: str
    value: float = Field(ge=0)


class TradeRequest(BaseModel):
    records: list[TradeRecord] = Field(min_length=1)


@router.post("/analyze")
def analyze_trade(request: TradeRequest):

    try:
        records = [
            record.model_dump()
            for record in request.records
        ]

        return analyze_trade_records(records)

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc)
        )

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Trade analysis failed: {exc}"
        )