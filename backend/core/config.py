import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "JalDrishti SIH2026"
    PROJECT_VERSION: str = "1.0.0"
    API_PREFIX: str = "/api"
    
    # Thresholds (IMD Standards)
    # IMD Rainfall Classification:
    # Heavy Rain: 64.5 to 115.5 mm/hr or mm/day
    # Very Heavy Rain: 115.6 to 204.4 mm
    # Extremely Heavy: > 204.4 mm
    # Cloudburst: > 100 mm in 1 hour or > 30 mm in 15 mins
    TIER1_HEAVY_RAINFALL_THRESHOLD_MM: float = 64.5
    TIER1_CLOUDBURST_15MIN_THRESHOLD_MM: float = 25.0
    
    # Grid Settings
    GRID_CELL_SIZE_METERS: int = 250
    # Kolkata Municipal Corporation (KMC) Core Bounding Box
    # Lat: 22.48 to 22.62, Lon: 88.30 to 88.42
    KMC_BOUNDS_MIN_LAT: float = 22.4800
    KMC_BOUNDS_MAX_LAT: float = 22.6100
    KMC_BOUNDS_MIN_LON: float = 88.3100
    KMC_BOUNDS_MAX_LON: float = 88.4200
    
    # Proximity Buffer Settings (Meters)
    IMPACT_BUFFER_RADIUS_METERS: float = 500.0
    ROAD_BUFFER_RADIUS_METERS: float = 350.0
    
    # Facility Criticality Weights (0.0 to 1.0)
    WEIGHT_HOSPITAL: float = 1.00
    WEIGHT_MAJOR_ROAD: float = 0.85
    WEIGHT_METRO_STATION: float = 0.80
    WEIGHT_POWER_SUBSTATION: float = 0.90
    WEIGHT_SCHOOL_SHELTER: float = 0.70
    WEIGHT_PUMPING_STATION: float = 0.95
    
    # Redis Configuration
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379/0")
    USE_REDIS: bool = False  # Graceful in-memory fallback enabled by default
    
    # Alert Dispatch API Keys (Mock Stubs)
    TWILIO_ACCOUNT_SID: str = os.getenv("TWILIO_ACCOUNT_SID", "AC_mock_sih2026_account_sid")
    TWILIO_AUTH_TOKEN: str = os.getenv("TWILIO_AUTH_TOKEN", "mock_auth_token_secret")
    TWILIO_PHONE_NUMBER: str = os.getenv("TWILIO_PHONE_NUMBER", "+18005550199")
    FAST2SMS_API_KEY: str = os.getenv("FAST2SMS_API_KEY", "mock_fast2sms_api_key")

    model_config = {"case_sensitive": True}

settings = Settings()
