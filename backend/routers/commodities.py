
from fastapi import APIRouter, HTTPException, Query

from backend.services.commodities_service import (
    get_instrument,
    get_market_overview,
)

commodities_router = APIRouter(
    prefix="/api/commodities",
    tags=["Commodities & Forex"]
)


@commodities_router.get("/")
def overview(
    period: str = Query(
        "1mo",
        pattern="^(5d|1mo|3mo|6mo|1y|2y|5y)$"
    )
):
    try:
        return get_market_overview(period)

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc)
        )

    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Market overview unavailable: {exc}"
        )


@commodities_router.get("/{symbol:path}")
def instrument(
    symbol: str,
    period: str = Query(
        "1mo",
        pattern="^(5d|1mo|3mo|6mo|1y|2y|5y)$"
    )
):
    try:
        return get_instrument(symbol, period)

    except ValueError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc)
        )

    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Instrument data unavailable: {exc}"
        )


# Compatibility alias
router = commodities_router
