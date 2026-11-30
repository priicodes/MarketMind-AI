
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="MarketMind AI",
    description="AI-powered financial intelligence platform for Indian and global markets",
    version="1.0.0"
)

# Frontend connection
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Router registration helper
def register_router(module_path, router_name="router"):
    try:
        module = __import__(module_path, fromlist=[router_name])
        router = getattr(module, router_name)
        app.include_router(router)
        print(f"Loaded: {module_path}")

    except Exception as e:
        print(f"Could not load {module_path}: {e}")


# Market data router
register_router("backend.routers.market_data")

# Technical analysis and candlestick detection
register_router("backend.routers.analysis")

# Existing project routers
register_router("backend.routers.news")
register_router("backend.routers.risk")
register_router("backend.routers.signals")
register_router("backend.routers.commodities")
register_router("backend.routers.company_comparison")
register_router("backend.routers.sector")
register_router("backend.routers.trade")


# Home endpoint
@app.get("/")
def home():
    return {
        "message": "MarketMind AI Backend is running",
        "status": "online",
        "version": "1.0.0"
    }


# Health check endpoint
@app.get("/health")
def health():
    return {
        "status": "healthy"
    }


# Run application
if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "backend.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )
