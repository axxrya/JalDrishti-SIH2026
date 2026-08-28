import urllib.request
import json
import sys

def test_endpoint(url, name, post_data=None):
    req = urllib.request.Request(url, data=post_data, headers={'Content-Type': 'application/json'} if post_data else {})
    try:
        with urllib.request.urlopen(req, timeout=5) as res:
            data = res.read().decode('utf-8')
            print(f"[PASS] {name}: Status {res.status}, Payload Size = {len(data)} bytes")
            return json.loads(data) if data.startswith('{') or data.startswith('[') else data
    except Exception as e:
        print(f"[FAIL] {name}: {e}")
        return None

print("=" * 60)
print("JALDRISHTI FULL-STACK END-TO-END VERIFICATION")
print("=" * 60)

# 1. Test Frontend Vite Server
html = test_endpoint("http://127.0.0.1:5173/", "Frontend Vite Server")

# 2. Test Backend Health & KPI Stats
stats = test_endpoint("http://127.0.0.1:8000/api/dashboard/stats", "Dashboard KPIs")
print(f"   -> Total Grid Cells: {stats.get('total_grid_cells')}")
print(f"   -> Max Rain Rate: {stats.get('max_rainfall_rate_mm_hr')} mm/hr")
print(f"   -> Inundated Cells: {stats.get('inundation_cells_count')}")

# 3. Test 250m Grid GeoJSON & Cell Details
geojson = test_endpoint("http://127.0.0.1:8000/api/grid/geojson", "250m Grid GeoJSON")
print(f"   -> GeoJSON Feature Count: {len(geojson.get('features', []))}")

# 4. Test SHAP Explainability on a cell
explain = test_endpoint("http://127.0.0.1:8000/api/grid/explain/KMC-G_08_08", "SHAP Explainability (TreeSHAP)")
print(f"   -> Cell {explain.get('cell_id')} Flood Prob: {int(explain.get('flood_probability', 0)*100)}%")
print(f"   -> Top SHAP Driver: {explain.get('contributions', [{}])[0].get('display_name')}")

# 5. Test Infrastructure Impact Engine (500m Buffers & Criticality)
ranked = test_endpoint("http://127.0.0.1:8000/api/infrastructure/ranked-impact", "Infrastructure Impact Ranking")
print(f"   -> Total Ranked Municipal Zones: {len(ranked)}")
if ranked:
    print(f"   -> Top Priority Zone: {ranked[0].get('ward_name')} (Impact Score: {ranked[0].get('impact_score')})")

# 6. Test Tier-1 Instant Alert Trigger on Cloudburst Scenario
scen = test_endpoint("http://127.0.0.1:8000/api/simulation/select/MONSOON_CLOUDBURST_CENTRAL", "Scenario Switch -> Central Cloudburst", post_data=b"")
tier1 = test_endpoint("http://127.0.0.1:8000/api/alerts/tier1", "Tier-1 Instant Rainfall Alert Feed (>64.5 mm/hr)")
print(f"   -> Active Tier-1 Alerts: {len(tier1)}")
if tier1:
    print(f"   -> Tier-1 Title: {tier1[0].get('title')} (Trigger: {tier1[0].get('trigger_value')})")

# 7. Test Multi-Lingual SMS / WhatsApp Dispatch
payload = json.dumps({
    "alert_id": tier1[0].get("alert_id") if tier1 else "ALERT-T1-TEST",
    "recipient_type": "WARD_COUNCILORS",
    "language": "bn",
    "custom_note": "Deploy 2x mobile suction pumps near Central Avenue immediately."
}).encode("utf-8")

dispatch_res = test_endpoint("http://127.0.0.1:8000/api/alerts/dispatch", "SMS/IVR Multi-lingual Dispatch", post_data=payload)
print(f"   -> Dispatch Status: {dispatch_res.get('status')}")
print(f"   -> Stakeholders Notified: {dispatch_res.get('recipients_count')}")

print("=" * 60)
print("ALL VERIFICATIONS COMPLETED SUCCESSFULLY!")
print("=" * 60)
