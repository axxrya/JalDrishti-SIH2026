import pytest
from core.config import settings
from models.schemas import RainfallStation, RainfallIngestRequest, CellFeature
from services.rainfall_service import rainfall_service
from services.tier1_alert_engine import tier1_alert_engine
from services.grid_engine import grid_engine
from services.waterlogging_ml import waterlogging_ml
from services.shap_explainer import shap_explainer
from services.infrastructure_engine import infrastructure_engine
from services.rule_engine import rule_engine
from services.nlp_formatter import nlp_formatter
from services.dispatch_service import dispatch_service
from services.simulation_service import simulation_service

def test_tier1_alert_triggers_immediately_on_heavy_rain():
    """
    Tier-1 Rule: Trigger instantly when rainfall crosses IMD Heavy threshold (> 64.5 mm/hr)
    without waiting for ML inference.
    """
    # 1. Normal rain under 64.5 mm/hr
    normal_station = RainfallStation(
        station_id="TEST_STN_1",
        station_name="Alipore Test Gauge",
        lat=22.533,
        lon=88.333,
        rainfall_rate_mm_hr=45.0,
        rainfall_1h_mm=45.0,
        rainfall_3h_mm=60.0,
        last_updated="Now"
    )
    alert_none = tier1_alert_engine.evaluate_station_rainfall(normal_station)
    assert alert_none is None

    # 2. Heavy rain > 64.5 mm/hr
    heavy_station = RainfallStation(
        station_id="TEST_STN_2",
        station_name="Thanthania Heavy Gauge",
        lat=22.580,
        lon=88.364,
        rainfall_rate_mm_hr=74.2,
        rainfall_1h_mm=74.2,
        rainfall_3h_mm=110.0,
        last_updated="Now"
    )
    alert = tier1_alert_engine.evaluate_station_rainfall(heavy_station)
    assert alert is not None
    assert alert.tier == "TIER_1_INSTANT"
    assert alert.severity in ["HIGH", "CRITICAL"]
    assert "74.2 mm/hr" in alert.trigger_value
    assert len(alert.text_en) > 10
    assert len(alert.text_bn) > 10

def test_grid_engine_generates_250m_cells_in_kolkata():
    """
    Verify 250m x 250m grid covers Kolkata Municipal Corporation area with realistic topo features.
    """
    cells = grid_engine.get_all_cells()
    assert len(cells) > 50
    first_cell = cells[0]
    assert first_cell.elevation_m >= 2.0 and first_cell.elevation_m <= 12.0
    assert first_cell.slope_pct >= 0.1
    assert first_cell.built_up_density >= 0.50
    assert len(first_cell.bbox) == 4

    geojson = grid_engine.get_geojson()
    assert geojson["type"] == "FeatureCollection"
    assert len(geojson["features"]) == len(cells)

def test_waterlogging_ml_predicts_valid_probabilities():
    """
    Verify ML model outputs flood probabilities strictly bounded between 0.0 and 1.0.
    """
    cells = grid_engine.get_all_cells()
    waterlogging_ml.predict_all_cells(cells)
    
    for c in cells:
        assert 0.0 <= c.flood_probability <= 1.0
        assert c.risk_level in ["LOW", "MODERATE", "HIGH", "SEVERE"]

def test_shap_explainer_computes_feature_attribution():
    """
    Verify SHAP explainer provides feature attributions explaining flood risk drivers.
    """
    sample_cell = grid_engine.get_all_cells()[0]
    sample_cell.rainfall_1h_mm = 80.0
    sample_cell.tide_level_m = 4.5
    sample_cell.elevation_m = 3.2
    
    explanation = shap_explainer.explain_cell(sample_cell)
    assert explanation.cell_id == sample_cell.cell_id
    assert len(explanation.contributions) >= 7
    # Rainfall and low elevation should have positive risk-increasing SHAP values
    top_factor = explanation.contributions[0]
    assert top_factor.impact_magnitude >= 0.0

def test_infrastructure_impact_engine_and_weights():
    """
    Verify 500m proximity buffer and Impact Score calculation for hospitals and roads.
    """
    facilities = infrastructure_engine.get_all_facilities()
    assert len(facilities) >= 10
    
    # Check that hospitals have highest weight (1.0)
    sskm = next(f for f in facilities if f.id == "HOSP_SSKM")
    assert sskm.criticality_weight == 1.0

    cells = grid_engine.get_all_cells()
    ranked = infrastructure_engine.rank_all_cells(cells)
    assert len(ranked) > 0
    # Top ranked should have highest impact score
    assert ranked[0].impact_score >= ranked[-1].impact_score

def test_simulation_scenarios_and_dispatch():
    """
    Test switching between Cyclone Amphan and Baseline scenarios and simulated SMS dispatch.
    """
    # 1. Switch to Cyclone Amphan
    amphan_res = simulation_service.run_scenario("CYCLONE_AMPHAN_EXTREME")
    assert amphan_res["high_risk_cells_count"] > 0

    # 2. Check active alerts generated
    active_alerts = rule_engine.evaluate_system_state(
        tier1_alerts=tier1_alert_engine.get_active_alerts(),
        ranked_zones=infrastructure_engine.rank_all_cells(grid_engine.get_all_cells()),
        cells=grid_engine.get_all_cells()
    )
    assert len(active_alerts) > 0

    # 3. Test SMS dispatch
    first_alert = active_alerts[0]
    dispatch_res = dispatch_service.dispatch_alert(
        alert=first_alert,
        recipient_type="WARD_COUNCILORS",
        language="bn",
        custom_note="Standby heavy suction trucks at College Street."
    )
    assert dispatch_res.recipients_count > 0
    assert "কেএমসি" in dispatch_res.message_preview
    assert dispatch_res.status == "Delivered (Simulated)"
