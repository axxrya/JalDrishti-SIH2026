import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from core.config import settings
from core.event_bus import event_bus
from api.routes import router as api_router

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("jaldrishti.main")

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing JalDrishti Disaster Management System...")
    await event_bus.initialize()
    logger.info("JalDrishti SIH2026 Early-Warning Service is LIVE!")
    yield
    logger.info("Shutting down JalDrishti Service.")

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.PROJECT_VERSION,
    description="Hyperlocal Rainfall Early-Warning & Critical Infrastructure Inundation Forecasting System (SIH 2026 - SIH26071)",
    lifespan=lifespan
)

# Enable CORS for frontend Vite development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API Router
app.include_router(api_router, prefix=settings.API_PREFIX)

@app.get("/", tags=["Health"])
def root():
    return {
        "system": "JalDrishti SIH2026",
        "reference_location": "Kolkata Municipal Corporation (KMC)",
        "status": "Operational",
        "version": settings.PROJECT_VERSION,
        "docs_url": "/docs"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
