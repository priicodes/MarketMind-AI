
from fastapi import APIRouter, HTTPException, Query

from backend.services.news_service import get_news_intelligence

router = APIRouter(
    prefix="/api/news",
    tags=["News Intelligence"]
)


@router.get("/")
def get_news(
    query: str = Query(default="stock market", min_length=1, max_length=100),
    limit: int = Query(default=20, ge=1, le=50)
):
    """Get financial news with sentiment and TF-IDF keywords."""
    try:
        return get_news_intelligence(query=query, limit=limit)

    except RuntimeError as exc:
        raise HTTPException(
            status_code=502,
            detail=str(exc)
        )


@router.get("/health")
def news_health():
    """Check that the News Intelligence router is available."""
    return {
        "module": "News Intelligence",
        "status": "ready",
        "sentiment_method": "Financial lexicon baseline",
        "keyword_method": "TF-IDF"
    }
