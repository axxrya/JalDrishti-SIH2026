import logging
from typing import List, Dict, Any, Optional
from models.schemas import SimulationScenarioConfig
from services.rainfall_service import rainfall_service
from services.tier1_alert_engine import tier1_alert_engine
from services.grid_engine import grid_engine
from services.waterlogging_ml import waterlogging_ml
from services.infrastructure_engine import infrastructure_engine
from services.rule_engine import rule_engine

logger = logging.getLogger("jaldrishti.simulation_service")

SCENARIOS: Dict[str, SimulationScenarioConfig] = {
    "BASELINE_NORMAL": SimulationScenarioConfig(
        scenario_id="BASELINE_NORMAL",
        name="Moderate Monsoon Baseline",
        description="Scattered monsoon showers (12-20 mm/hr). Open Hooghly lock-gates. Normal municipal operations.",
        icon="⛅",
        rainfall_multiplier=0.6,
        hooghly_tide_m=2.2,
        pump_operational_pct=1.0,
        focus_zones=["Citywide Standard"]
    ),
    "MONSOON_CLOUDBURST_CENTRAL": SimulationScenarioConfig(
        scenario_id="MONSOON_CLOUDBURST_CENTRAL",
        name="Central Kolkata Cloudburst (78 mm/hr)",
        description="Severe localized downpour (>64.5 mm/hr) over Thanthania, Amherst Street & College Square. Instant Tier-1 Alert.",
        icon="⛈️",
        rainfall_multiplier=3.8,
        hooghly_tide_m=3.0,
        pump_operational_pct=1.0,
        focus_zones=["Thanthania Kalibari", "Amherst Street", "College Street", "Central Avenue"]
    ),
    "CYCLONE_AMPHAN_EXTREME": SimulationScenarioConfig(
        scenario_id="CYCLONE_AMPHAN_EXTREME",
        name="Cyclone Extreme Event (110 mm/hr + 4.8m High Tide)",
        description="Extreme gale & torrential downpour with Hooghly High Tide locking all sluice gates. Heavy infrastructure threat.",
        icon="🌀",
        rainfall_multiplier=5.5,
        hooghly_tide_m=4.8,
        pump_operational_pct=0.65,
        focus_zones=["All Wards", "SSKM Hospital", "Maa Flyover", "Park Street", "Behala"]
    ),
    "BEHALA_SOUTH_OUTBREAK": SimulationScenarioConfig(
        scenario_id="BEHALA_SOUTH_OUTBREAK",
        name="South Kolkata & Behala Inundation",
        description="Drainage bottleneck & heavy showers (82 mm/hr) along Diamond Harbour Road and Taratala low basin.",
        icon="🌊",
        rainfall_multiplier=4.2,
        hooghly_tide_m=3.5,
        pump_operational_pct=0.85,
        focus_zones=["Behala Chowrasta", "Taratala", "Diamond Harbour Road", "Mominpore"]
    )
}

class SimulationService:
    """
    Simulation & Weather Scenario Management Engine.
    Executes end-to-end multi-layer pipeline:
    Rainfall Update -> Tier-1 Instant Trigger -> Grid IDW Interpolation -> ML Prediction -> Impact Ranking -> Rule Engine
    """
    def __init__(self):
        self.current_scenario_id = "BASELINE_NORMAL"
        self.custom_tide_m = 2.2
        self.custom_pump_capacity = 1.0
        # Initialize default simulation state
        self.run_scenario("BASELINE_NORMAL")

    def get_available_scenarios(self) -> List[SimulationScenarioConfig]:
        return list(SCENARIOS.values())

    def run_scenario(self, scenario_id: str) -> Dict[str, Any]:
        """
        Executes complete pipeline for chosen weather scenario.
        """
        if scenario_id not in SCENARIOS:
            scenario_id = "BASELINE_NORMAL"

        cfg = SCENARIOS[scenario_id]
        self.current_scenario_id = scenario_id
        self.custom_tide_m = cfg.hooghly_tide_m
        self.custom_pump_capacity = cfg.pump_operational_pct

        logger.info(f"Simulating scenario: {cfg.name}")

        # 1. Update AWS Rainfall Stations
        if scenario_id == "MONSOON_CLOUDBURST_CENTRAL":
            # Focus on Central Kolkata (Lat 22.575, Lon 88.365)
            rainfall_service.update_all_stations_rate(
                multiplier=1.2,
                hotspot_lat=22.5750,
                hotspot_lon=22.3650,
                burst_amount=76.0
            )
            # Ensure Palmer's Bridge and Ballygunge cross heavy threshold
            s_palmers = rainfall_service.get_station("KMC_PALMERS_BR")
            if s_palmers:
                s_palmers.rainfall_rate_mm_hr = 78.5
                s_palmers.is_heavy = True
        elif scenario_id == "CYCLONE_AMPHAN_EXTREME":
            rainfall_service.update_all_stations_rate(
                multiplier=4.8,
                burst_amount=50.0
            )
        elif scenario_id == "BEHALA_SOUTH_OUTBREAK":
            rainfall_service.update_all_stations_rate(
                multiplier=1.5,
                hotspot_lat=22.4950,
                hotspot_lon=88.3180,
                burst_amount=68.0
            )
            s_behala = rainfall_service.get_station("KMC_BEHALA")
            if s_behala:
                s_behala.rainfall_rate_mm_hr = 84.0
                s_behala.is_heavy = True
        else:  # BASELINE
            rainfall_service._initialize_stations()

        # 2. Layer 1: Run Tier-1 Instant Alert Evaluation (Decoupled)
        stations = rainfall_service.get_all_stations()
        tier1_alerts = tier1_alert_engine.evaluate_all_stations(stations)

        # 3. Layer 2: Grid Interpolation & ML Waterlogging Prediction
        cells = grid_engine.get_all_cells()
        for cell in cells:
            rate, acc1, acc3 = rainfall_service.interpolate_cell_rainfall(cell.center_lat, cell.center_lon)
            cell.rainfall_1h_mm = acc1
            cell.rainfall_3h_mm = acc3
            cell.tide_level_m = self.custom_tide_m
            cell.pump_capacity_status = self.custom_pump_capacity

        # Run batch ML inference
        waterlogging_ml.predict_all_cells(cells)

        # 4. Layer 3: Infrastructure Proximity Impact Scoring & Ranking
        ranked_zones = infrastructure_engine.rank_all_cells(cells)

        # 5. Layer 4: Deterministic Response Bulletins
        all_alerts = rule_engine.evaluate_system_state(
            tier1_alerts=tier1_alert_engine.get_active_alerts(),
            ranked_zones=ranked_zones,
            cells=cells
        )

        return {
            "scenario": cfg,
            "tier1_alerts_count": len(tier1_alert_engine.get_active_alerts()),
            "total_alerts_count": len(all_alerts),
            "high_risk_cells_count": len([c for c in cells if c.risk_level in ["HIGH", "SEVERE"]]),
            "timestamp": "Now"
        }

    def apply_custom_parameters(
        self,
        uniform_rain_mm_hr: Optional[float] = None,
        tide_m: Optional[float] = None,
        pump_pct: Optional[float] = None,
        cloudburst_lat: Optional[float] = None,
        cloudburst_lon: Optional[float] = None,
        cloudburst_intensity_mm: Optional[float] = None
    ) -> Dict[str, Any]:
        """
        Applies interactive slider adjustments or manual cloudburst painting.
        """
        if tide_m is not None:
            self.custom_tide_m = round(tide_m, 2)
        if pump_pct is not None:
            self.custom_pump_capacity = round(pump_pct, 2)

        if uniform_rain_mm_hr is not None:
            for s in rainfall_service.stations.values():
                s.rainfall_rate_mm_hr = round(uniform_rain_mm_hr, 1)
                s.rainfall_1h_mm = round(uniform_rain_mm_hr * 0.95, 1)
                s.rainfall_3h_mm = round(uniform_rain_mm_hr * 1.5, 1)
                s.is_heavy = uniform_rain_mm_hr >= 64.5
                s.is_cloudburst = uniform_rain_mm_hr >= 80.0

        if cloudburst_lat and cloudburst_lon and cloudburst_intensity_mm:
            rainfall_service.update_all_stations_rate(
                multiplier=1.0,
                hotspot_lat=cloudburst_lat,
                hotspot_lon=cloudburst_lon,
                burst_amount=cloudburst_intensity_mm
            )

        # Re-run pipeline
        stations = rainfall_service.get_all_stations()
        tier1_alert_engine.evaluate_all_stations(stations)

        cells = grid_engine.get_all_cells()
        for cell in cells:
            rate, acc1, acc3 = rainfall_service.interpolate_cell_rainfall(cell.center_lat, cell.center_lon)
            cell.rainfall_1h_mm = acc1
            cell.rainfall_3h_mm = acc3
            cell.tide_level_m = self.custom_tide_m
            cell.pump_capacity_status = self.custom_pump_capacity

        waterlogging_ml.predict_all_cells(cells)
        ranked_zones = infrastructure_engine.rank_all_cells(cells)
        
        all_alerts = rule_engine.evaluate_system_state(
            tier1_alerts=tier1_alert_engine.get_active_alerts(),
            ranked_zones=ranked_zones,
            cells=cells
        )

        return {
            "status": "Updated",
            "tier1_alerts_count": len(tier1_alert_engine.get_active_alerts()),
            "total_alerts_count": len(all_alerts),
            "high_risk_cells_count": len([c for c in cells if c.risk_level in ["HIGH", "SEVERE"]])
        }

simulation_service = SimulationService()
