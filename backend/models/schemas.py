from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
from datetime import datetime

class RainfallStation(BaseModel):
    station_id: str
    station_name: str
    lat: float
    lon: float
    rainfall_rate_mm_hr: float
    rainfall_1h_mm: float
    rainfall_3h_mm: float
    is_heavy: bool = False
    is_cloudburst: bool = False
    status: str = "Active"
    last_updated: str

class RainfallIngestRequest(BaseModel):
    station_id: Optional[str] = None
    station_name: Optional[str] = None
    lat: Optional[float] = None
    lon: Optional[float] = None
    rainfall_rate_mm_hr: float
    rainfall_1h_mm: Optional[float] = None
    rainfall_3h_mm: Optional[float] = None

class CellFeature(BaseModel):
    cell_id: str
    row: int
    col: int
    center_lat: float
    center_lon: float
    bbox: List[float]  # [min_lon, min_lat, max_lon, max_lat]
    ward_name: str
    ward_no: int
    elevation_m: float
    slope_pct: float
    dist_to_drain_m: float
    built_up_density: float
    soil_permeability: float
    rainfall_1h_mm: float
    rainfall_3h_mm: float
    tide_level_m: float
    pump_capacity_status: float
    flood_probability: float = 0.0
    risk_level: str = "LOW"  # LOW, MODERATE, HIGH, SEVERE
    impact_score: float = 0.0
    impact_rank: Optional[int] = None
    nearby_facilities_count: int = 0

class SHAPFeatureContribution(BaseModel):
    feature_name: str
    display_name: str
    feature_value: float
    unit: str
    shap_value: float
    direction: str  # "increases_risk" or "decreases_risk"
    impact_magnitude: float
    explanation: str

class SHAPExplanationResponse(BaseModel):
    cell_id: str
    ward_name: str
    flood_probability: float
    base_probability: float
    risk_level: str
    contributions: List[SHAPFeatureContribution]
    summary: str

class FacilityItem(BaseModel):
    id: str
    name: str
    facility_type: str  # "hospital", "school", "major_road", "metro", "pumping_station", "power_substation"
    lat: float
    lon: float
    criticality_weight: float
    ward_no: int
    ward_name: str
    contact_person: Optional[str] = None
    contact_phone: Optional[str] = None

class NearbyFacilityInfo(BaseModel):
    facility_id: str
    name: str
    facility_type: str
    distance_m: float
    criticality_weight: float
    lat: float
    lon: float

class MunicipalActionAdvisory(BaseModel):
    action_type: str  # "PUMP_DEPLOYMENT", "TRAFFIC_DIVERSION", "HOSPITAL_CORRIDOR", "PUBLIC_ADVISORY"
    priority: str  # "IMMEDIATE", "HIGH", "STANDBY"
    target_unit: str
    directive: str
    resource_needed: str

class ImpactRankedZone(BaseModel):
    cell_id: str
    ward_name: str
    ward_no: int
    center_lat: float
    center_lon: float
    flood_probability: float
    impact_score: float
    risk_level: str
    nearby_facilities: List[NearbyFacilityInfo]
    advisories: List[MunicipalActionAdvisory]

class AlertItem(BaseModel):
    alert_id: str
    tier: str  # "TIER_1_INSTANT" or "TIER_2_WATERLOGGING_ML"
    severity: str  # "CRITICAL", "HIGH", "MODERATE", "ADVISORY"
    title: str
    timestamp: str
    trigger_metric: str
    trigger_value: str
    affected_wards: List[str]
    affected_cells_count: int
    action_directive: str
    text_en: str
    text_bn: str
    text_hi: str
    status: str = "Active"

class SMSDispatchRequest(BaseModel):
    alert_id: str
    recipient_type: str  # "WARD_COUNCILORS", "TRAFFIC_POLICE", "HOSPITAL_SUPERINTENDENTS", "DRAINAGE_DEP", "ALL"
    language: str = "en"  # "en", "bn", "hi"
    custom_note: Optional[str] = None

class SMSDispatchResult(BaseModel):
    dispatch_id: str
    alert_id: str
    recipients_count: int
    channel: str = "SMS/IVR Stub"
    status: str = "Delivered (Simulated)"
    timestamp: str
    message_preview: str
    recipients_sample: List[Dict[str, str]]

class SimulationScenarioConfig(BaseModel):
    scenario_id: str
    name: str
    description: str
    icon: str
    rainfall_multiplier: float
    hooghly_tide_m: float
    pump_operational_pct: float
    focus_zones: List[str]

class DashboardStats(BaseModel):
    total_grid_cells: int
    total_area_sqkm: float
    active_tier1_alerts: int
    inundation_cells_count: int
    high_risk_hospitals_count: int
    high_risk_roads_count: int
    max_rainfall_rate_mm_hr: float
    hooghly_tide_m: float
    pumps_active_count: int
    simulated_dispatches_count: int
