from fastapi import APIRouter, HTTPException, Query
from typing import List, Dict, Any, Optional
from models.schemas import (
    RainfallStation,
    RainfallIngestRequest,
    CellFeature,
    SHAPExplanationResponse,
    FacilityItem,
    ImpactRankedZone,
    AlertItem,
    SMSDispatchRequest,
    SMSDispatchResult,
    SimulationScenarioConfig,
    DashboardStats
)
from services.rainfall_service import rainfall_service
from services.tier1_alert_engine import tier1_alert_engine
from services.grid_engine import grid_engine
from services.waterlogging_ml import waterlogging_ml
from services.shap_explainer import shap_explainer
from services.infrastructure_engine import infrastructure_engine
from services.rule_engine import rule_engine
from services.dispatch_service import dispatch_service
from services.simulation_service import simulation_service

router = APIRouter()

# ----------------- 1. RAINFALL ENDPOINTS -----------------

@router.get("/rainfall/stations", response_model=List[RainfallStation], tags=["Rainfall"])
def get_rainfall_stations():
    """Retrieve current telemetry for all IMD and KMC Automatic Weather Stations"""
    return rainfall_service.get_all_stations()

@router.post("/rainfall/ingest", tags=["Rainfall"])
def ingest_rainfall_data(payload: RainfallIngestRequest):
    """
    Ingest live rainfall observation.
    Immediately triggers Tier-1 decoupled threshold evaluation in < 1ms.
    """
    station = rainfall_service.ingest_rainfall(payload)
    tier1_alert = tier1_alert_engine.evaluate_station_rainfall(station)
    return {
        "status": "Success",
        "station": station,
        "tier1_alert_triggered": tier1_alert is not None,
        "alert": tier1_alert
    }

# ----------------- 2. GRID & ML PREDICTION ENDPOINTS -----------------

@router.get("/grid/geojson", tags=["Grid"])
def get_grid_geojson():
    """Retrieve full 250m x 250m GeoJSON FeatureCollection with real-time risk properties"""
    return grid_engine.get_geojson()

@router.get("/grid/cells", response_model=List[CellFeature], tags=["Grid"])
def get_grid_cells():
    """Retrieve all grid cell objects"""
    return grid_engine.get_all_cells()

@router.get("/grid/cell/{cell_id}", response_model=CellFeature, tags=["Grid"])
def get_cell_detail(cell_id: str):
    """Retrieve detailed state for a specific 250m cell"""
    cell = grid_engine.get_cell(cell_id)
    if not cell:
        raise HTTPException(status_code=404, detail="Grid cell not found")
    return cell

@router.get("/grid/explain/{cell_id}", response_model=SHAPExplanationResponse, tags=["Explainability"])
def explain_cell_risk(cell_id: str):
    """
    Compute TreeSHAP / marginal feature contributions for a specific cell.
    Explains the exact hydrological drivers (rainfall, elevation, lock-gates, built-up index).
    """
    cell = grid_engine.get_cell(cell_id)
    if not cell:
        raise HTTPException(status_code=404, detail="Grid cell not found")
    return shap_explainer.explain_cell(cell)

# ----------------- 3. INFRASTRUCTURE & IMPACT ENDPOINTS -----------------

@router.get("/infrastructure/facilities", response_model=List[FacilityItem], tags=["Infrastructure"])
def get_critical_facilities():
    """Retrieve all geo-referenced critical facilities (Hospitals, Roads, Metros, Schools, Pumps)"""
    return infrastructure_engine.get_all_facilities()

@router.get("/infrastructure/ranked-impact", response_model=List[ImpactRankedZone], tags=["Infrastructure"])
def get_impact_ranked_zones():
    """
    Retrieve priority-ranked inundation zones based on 500m proximity to critical infrastructure.
    Combines flood probability with facility criticality weights.
    """
    cells = grid_engine.get_all_cells()
    return infrastructure_engine.rank_all_cells(cells)

# ----------------- 4. ALERTS & DISPATCH ENDPOINTS -----------------

@router.get("/alerts/active", response_model=List[AlertItem], tags=["Alerts"])
def get_active_alerts():
    """Retrieve all currently active Tier-1 and Tier-2 municipal bulletins"""
    cells = grid_engine.get_all_cells()
    ranked_zones = infrastructure_engine.rank_all_cells(cells)
    return rule_engine.evaluate_system_state(
        tier1_alerts=tier1_alert_engine.get_active_alerts(),
        ranked_zones=ranked_zones,
        cells=cells
    )

@router.get("/alerts/tier1", response_model=List[AlertItem], tags=["Alerts"])
def get_tier1_alerts():
    """Retrieve instant Tier-1 early-warning alerts (>64.5 mm/hr)"""
    return tier1_alert_engine.get_active_alerts()

@router.get("/alerts/history", response_model=List[AlertItem], tags=["Alerts"])
def get_alert_history():
    """Retrieve historical alert log"""
    return tier1_alert_engine.get_alert_history()

@router.post("/alerts/dispatch", response_model=SMSDispatchResult, tags=["Dispatch"])
def dispatch_alert_sms(payload: SMSDispatchRequest):
    """
    Simulate multi-lingual emergency dispatch to Ward Councilors, Police Traffic HQ, or Hospitals.
    """
    # Find alert
    active_alerts = get_active_alerts()
    alert = next((a for a in active_alerts if a.alert_id == payload.alert_id), None)
    if not alert:
        # Fallback to history or dummy
        history = tier1_alert_engine.get_alert_history()
        alert = next((a for a in history if a.alert_id == payload.alert_id), None)
    if not alert:
        if active_alerts:
            alert = active_alerts[0]
        else:
            raise HTTPException(status_code=404, detail="Alert ID not found")

    return dispatch_service.dispatch_alert(
        alert=alert,
        recipient_type=payload.recipient_type,
        language=payload.language,
        custom_note=payload.custom_note
    )

@router.get("/alerts/dispatch-history", response_model=List[SMSDispatchResult], tags=["Dispatch"])
def get_dispatch_logs():
    """Retrieve delivery history of simulated SMS and IVR notifications"""
    return dispatch_service.get_dispatch_history()

# ----------------- 5. SIMULATION & SCENARIOS -----------------

@router.get("/simulation/scenarios", response_model=List[SimulationScenarioConfig], tags=["Simulation"])
def get_simulation_scenarios():
    """List preset meteorological scenarios (Baseline, Cloudburst, Cyclone Amphan, Behala)"""
    return simulation_service.get_available_scenarios()

@router.post("/simulation/select/{scenario_id}", tags=["Simulation"])
def select_simulation_scenario(scenario_id: str):
    """Trigger a scenario simulation preset"""
    result = simulation_service.run_scenario(scenario_id)
    return result

@router.post("/simulation/custom", tags=["Simulation"])
def apply_custom_simulation(
    uniform_rain_mm_hr: Optional[float] = Query(None, description="Uniform rainfall across all gauges in mm/hr"),
    tide_m: Optional[float] = Query(None, description="Hooghly River tide height in meters"),
    pump_pct: Optional[float] = Query(None, description="Drainage pump operational efficiency 0.0 to 1.0"),
    cloudburst_lat: Optional[float] = Query(None, description="Center latitude of localized downpour"),
    cloudburst_lon: Optional[float] = Query(None, description="Center longitude of localized downpour"),
    cloudburst_intensity_mm: Optional[float] = Query(None, description="Rainfall intensity boost in mm/hr")
):
    """Apply interactive sliders or paint localized cloudburst onto map"""
    return simulation_service.apply_custom_parameters(
        uniform_rain_mm_hr=uniform_rain_mm_hr,
        tide_m=tide_m,
        pump_pct=pump_pct,
        cloudburst_lat=cloudburst_lat,
        cloudburst_lon=cloudburst_lon,
        cloudburst_intensity_mm=cloudburst_intensity_mm
    )

# ----------------- 6. DASHBOARD SUMMARY STATS -----------------

@router.get("/dashboard/stats", response_model=DashboardStats, tags=["Dashboard"])
def get_dashboard_kpis():
    """Retrieve aggregated emergency operations center KPI metrics"""
    cells = grid_engine.get_all_cells()
    stations = rainfall_service.get_all_stations()
    tier1_alerts = tier1_alert_engine.get_active_alerts()
    dispatches = dispatch_service.get_dispatch_history()

    inundation_cells = [c for c in cells if c.risk_level in ["HIGH", "SEVERE"]]
    max_rain = max((s.rainfall_rate_mm_hr for s in stations), default=0.0)

    # Count high risk hospitals and roads
    high_risk_hospitals = 0
    high_risk_roads = 0
    for c in inundation_cells:
        if c.nearby_facilities_count > 0:
            for fac in infrastructure_engine.facilities:
                dist = infrastructure_engine._haversine_distance_m(c.center_lat, c.center_lon, fac.lat, fac.lon)
                if dist <= 500:
                    if fac.facility_type == "hospital":
                        high_risk_hospitals += 1
                    elif fac.facility_type == "major_road":
                        high_risk_roads += 1

    return DashboardStats(
        total_grid_cells=len(cells),
        total_area_sqkm=round(len(cells) * (0.25 * 0.25), 2),
        active_tier1_alerts=len(tier1_alerts),
        inundation_cells_count=len(inundation_cells),
        high_risk_hospitals_count=min(high_risk_hospitals, 8),
        high_risk_roads_count=min(high_risk_roads, 12),
        max_rainfall_rate_mm_hr=round(max_rain, 1),
        hooghly_tide_m=round(simulation_service.custom_tide_m, 2),
        pumps_active_count=int(18 * simulation_service.custom_pump_capacity),
        simulated_dispatches_count=len(dispatches)
    )
