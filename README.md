# JalDrishti (জলদৃষ্টি)

### Hyperlocal Rainfall Early-Warning & Critical Infrastructure Inundation Forecasting System

**Smart India Hackathon 2026** | **Problem Statement ID:** SIH26071 | **Theme:** Disaster Management  
**Reference City Implementation:** Kolkata Municipal Corporation (KMC)

---

## 🌊 Overview

**JalDrishti** is a full-stack, AI-powered disaster management and urban flood forecasting platform designed to deliver **sub-kilometer hyperlocal flood predictions** and prioritize emergency municipal response.

Traditional city-wide weather warnings often lack spatial granularity and actionable infrastructure context. JalDrishti addresses this by decoupling ultra-fast, deterministic heavy rainfall alerts from deep spatial machine learning and ranking flood risks according to their proximity to **hospitals, trauma centers, major arterial roads, and schools**.

---

## 🏛️ System Architecture

```
                                  [ Rainfall Telemetry Ingestion ]
                                  (IMD AWS Stations / Radar Feeds)
                                                 │
                   ┌─────────────────────────────┴─────────────────────────────┐
                   ▼                                                           ▼
     [ Layer 1: Tier-1 Instant Alert ]                          [ Layer 2: Tier-2 Waterlogging ML ]
     • Rule: Rain Rate > 64.5 mm/hr                             • 250m × 250m Spatial Grid (KMC)
     • Sub-millisecond instant trigger                          • Topography: Elevation, Slope, Canals
     • Decoupled from ML inference                              • Built-up Density, Soil Infiltration
     • Immediate Pub/Sub broadcast                              • Hooghly Tide Level & Pump Capacity
                                                                • Random Forest / XGBoost Model
                                                                • TreeSHAP Model Explainability
                                                                               │
                                                                               ▼
                                                                [ Layer 3: Infrastructure Impact Engine ]
                                                                • Critical POIs: SSKM, Med College, Flyovers
                                                                • 500m / 350m Proximity Buffers
                                                                • Impact Score = Flood Prob × Criticality
                                                                               │
                                                                               ▼
                                                                [ Layer 4: Deterministic Rule Engine ]
                                                                • Mandated Municipal Action Directives
                                                                • Multi-Lingual NLP Alerts (EN / BN / HI)
                                                                • Twilio / Fast2SMS Dispatch Stub
                                                                               │
                                                                               ▼
                                          [ Command Center Dashboard (React + Leaflet + SHAP Visualizer) ]
```

### 1. Layer 1: Tier-1 Instant Rainfall Alert
* **Trigger:** Instantly fires when any Automatic Weather Station (AWS) or telemetry gauge exceeds the IMD "Heavy Rainfall" threshold (**> 64.5 mm/hr**) or cloudburst threshold (**> 80 mm/hr**).
* **Decoupling:** Executes in **< 1 millisecond** without blocking or waiting for ML model inference.
* **Action:** Immediately triggers flashing red visual/audio alerts and dispatches preliminary early warnings to ward disaster crews.

### 2. Layer 2: Tier-2 250m × 250m Waterlogging ML Model
* **Spatial Resolution:** 250m × 250m grid overlaid across Kolkata Municipal Corporation (2,668 discrete grid cells).
* **Hydrological & Topographic Features:**
  1. `rainfall_1h_mm`: Hyperlocal 1-hour rainfall accumulation (IDW interpolated).
  2. `rainfall_3h_mm`: Cumulative 3-hour antecedent rainfall.
  3. `elevation_m`: Ground elevation from DEM (3.0m – 9.5m ASL in Kolkata delta).
  4. `slope_pct`: Terrain slope gradient (0.2% – 1.8%).
  5. `dist_to_drain_m`: Distance to nearest storm canal (Circular Canal, Beliaghata Canal, Hooghly River, Adi Ganga).
  6. `built_up_density`: Impervious surface ratio (concrete/asphalt coverage).
  7. `soil_permeability`: Infiltration capacity index.
  8. `tide_level_m`: Hooghly River tidal height (levels > 3.2m force sluice lock-gates closed, halting gravity discharge).
  9. `pump_capacity_status`: Operational pumping station efficiency.
* **Model Explainability (TreeSHAP):** Computes exact positive (+SHAP) and negative (-SHAP) feature attributions for every grid cell, showing disaster officers *why* a specific ward is at 85% flood risk.

### 3. Layer 3: Infrastructure Impact Engine
* **Critical Facilities Catalog:** Geo-referenced hospitals (SSKM, Medical College, NRS, CNMC, Fortis, RG Kar), major arterial flyovers (Maa Flyover, AJC Bose Road, EM Bypass, Central Avenue), metro interchange hubs (Esplanade, Shyambazar, Sealdah), and drainage pumping stations (Palmer's Bridge, Ballygunge).
* **Impact Scoring Equation:**
  $$\text{Impact Score}_i = \sum_{j \in \text{Facilities within Buffer}} P(\text{Flood}_i) \times W_j \times \left(1.0 - 0.5 \times \frac{d_{ij}}{R_{\text{buffer}}}\right)$$
  *(Buffer: 500m for Hospitals & Schools, 350m for Major Arterial Roads)*.
* **Prioritization:** Ranks all inundated cells by municipal priority to guide mobile pump deployment and traffic diversions.

### 4. Layer 4: Deterministic Rule Engine & Multi-Lingual Dispatch
* **Rule Engine:** Deterministic mapping of risk states to operational action directives (sandbags, mobile suction trucks, traffic diversion guards, hospital green corridors).
* **NLP Formatter:** Formats clear, multi-lingual emergency bulletins tailored for Ward Councilors, Police Traffic HQ, and Hospital Superintendents in **English**, **বাংলা (Bengali)**, and **हिंदी (Hindi)**.
* **Delivery Gateway:** Twilio & Fast2SMS API stubs with delivery receipt logging.

---

## 🔄 End-to-End Technical Workflow

The technical pipeline processes incoming rainfall telemetry through a five-stage deterministic and AI-driven sequence:

```mermaid
flowchart TD
    subgraph S0["Stage 0: Telemetry Ingestion & Tier-1 Alert (< 1ms)"]
        A["IMD AWS Telemetry / Radar Feeds"] --> B{"Rainfall > 64.5 mm/hr?"}
        B -- "YES (Heavy / Cloudburst)" --> C["⚡ Fire Tier-1 Instant Flash Alert"]
        B -- "NO" --> D["Normal Operations Log"]
        C --> E["KMC Command Audio-Visual Alarm & Immediate Pub/Sub"]
    end

    subgraph S1["Stage 1: Spatial Grid & Topography (KMC)"]
        A --> F["Inverse Distance Weighting (IDW) Interpolation"]
        F --> G["2,668 Discrete 250m × 250m Grid Cells"]
        H["SRTM DEM Elevation & Slope"] --> G
        I["OSM Canals & Drainage Network"] --> G
        J["Built-up Impervious Index & Soil Permeability"] --> G
        K["CWC Hooghly Tidal Height & Pumping Station Telemetry"] --> G
    end

    subgraph S2["Stage 2: Waterlogging ML & TreeSHAP Attribution (< 150ms)"]
        G --> L["10-Feature Hydrological Vector"]
        L --> M["Random Forest / XGBoost Inference"]
        M --> N["Calibrated Flood Probability (0.0 to 1.0) & Risk Level"]
        M --> O["TreeSHAP Attribution Engine (+/- Factor Waterfall)"]
    end

    subgraph S3["Stage 3: Infrastructure Impact Prioritization"]
        N --> P["Spatial Proximity Analysis (500m Hospital / 350m Road Buffers)"]
        Q["Geo-referenced Critical POIs (SSKM, Medical College, Flyovers)"] --> P
        P --> R["Impact Score Calculation (Flood Prob × Criticality Weight × Distance Decay)"]
        R --> S["Ranked Municipal Response Matrix"]
    end

    subgraph S4["Stage 4: Deterministic Rule Engine & Multi-Lingual Dispatch"]
        S --> T["Deterministic Municipal Response Rules"]
        T --> U["Action Directives: Suction Pumps, Green Corridors, Traffic Diversions"]
        U --> V["NLP Trilingual Formatter (English, বাংলা, हिंदी)"]
        V --> W["Twilio & Fast2SMS Gateways (Ward Councilors, Traffic HQ, Hospitals)"]
    end

    subgraph S5["Stage 5: Command Center & Disaster Studio"]
        N --> X["React Leaflet GIS Choropleth Command Dashboard"]
        O --> X
        S --> X
        W --> X
        Y["Disaster Simulation Studio (Amphan, Cloudburst, Tidal Lock)"] --> G
    end
```

### Stage-by-Stage Implementation Pipeline

| Stage | Component | Latency | Core Operations & Algorithms |
|---|---|---|---|
| **Stage 0: Ingestion & Tier-1 Instant Alert** | `RainfallService` & `Tier1AlertEngine` | **< 1 ms** | • Polls/simulates IMD Automatic Weather Station (AWS) network across Kolkata (Alipore, Dum Dum, Ballygunge, Palmer's Bridge, Behala, Mominpore, etc.).<br>• Deterministic threshold comparison against IMD criteria (**> 64.5 mm/hr** for heavy rainfall, **> 80 mm/hr** for localized cloudburst).<br>• Decoupled from ML inference to guarantee zero blocking latency and trigger immediate audio-visual alarms across the municipal operations center. |
| **Stage 1: Spatial Grid & Hydrological Mapping** | `GridEngine` | **< 50 ms** | • Overlays a regular 250m × 250m spatial lattice across the Kolkata Municipal Corporation bounds (2,668 discrete grid cells).<br>• Computes Inverse Distance Weighting (IDW) interpolation from rainfall stations onto each grid centroid.<br>• Integrates SRTM Digital Elevation Models (3m–10m ASL), slope gradient, Euclidean distance to major drainage canals (Circular Canal, Beliaghata Canal, Adi Ganga, Hooghly River), impervious built-up ratio, and soil infiltration capacity. |
| **Stage 2: Waterlogging ML & TreeSHAP Explainability** | `WaterloggingMLModel` & `ShapExplainer` | **< 150 ms** | • Assembles a 10-dimensional feature vector per cell combining real-time rainfall, terrain characteristics, Hooghly tidal surge, and pump operating capacity.<br>• Executes an ensemble Random Forest / XGBoost classifier outputting calibrated flood probabilities ($P \in [0.0, 1.0]$) categorized into Low, Moderate, High, and Severe risk.<br>• TreeSHAP computes exact local attributions for each feature, identifying whether inundation is primarily driven by cloudburst volume, basin elevation, or tidal lock-gate closure. |
| **Stage 3: Infrastructure Impact Scoring** | `InfrastructureEngine` | **< 30 ms** | • Performs spatial proximity queries around critical municipal points of interest (500m circular buffers around SSKM, Medical College, NRS, RG Kar, and 350m along arterial flyovers like Maa Flyover, AJC Bose Road, and EM Bypass).<br>• Computes distance-decayed Impact Scores: $$\text{Impact Score}_i = \sum_{j \in \text{Buffer}} P(\text{Flood}_i) \times W_j \times \left(1 - 0.5 \frac{d_{ij}}{R}\right)$$<br>• Ranks all inundated cells by municipal criticality to guide emergency resource dispatch. |
| **Stage 4: Deterministic Rule Engine & Multi-Lingual Dispatch** | `RuleEngine`, `NLPFormatter`, `DispatchService` | **< 40 ms** | • Deterministically maps risk states and affected infrastructure to concrete operational actions (deployment of 500 GPM mobile diesel pumps, Kolkata Police traffic diversions, Green Corridor ambulance routes).<br>• Safe, non-hallucinatory NLP formatting generates clear, multi-lingual emergency bulletins in **English**, **বাংলা (Bengali)**, and **हिंदी (Hindi)**.<br>• Transmits dispatches via Twilio SMS and Fast2SMS gateway stubs with full delivery audit logging. |
| **Stage 5: Command Center & Disaster Simulation Studio** | React + Leaflet Frontend | **60 FPS** | • High-performance interactive GIS choropleth rendering 2,668 grid cells with dynamic risk palettes.<br>• Slide-out Cell Inspector drawer displaying live TreeSHAP waterfall contribution charts and nearest POIs.<br>• Disaster Simulation Studio supporting preset historical events (Cyclone Amphan, Central Kolkata Cloudburst, Behala Outbreak), manual rainfall/tide/pump sliders, and a brush-based Cloudburst Painter tool. |

---

## 📊 Prototype Data Strategy (Mock vs. Production Real Data)

| Component | Prototype Status | Production Data Source / Migration Path |
|---|---|---|
| **Rainfall Telemetry** | Simulated IMD AWS network across 8 Kolkata stations (Alipore, Dum Dum, Ballygunge, Palmer's Bridge, Behala, etc.) + IDW interpolation | Live IMD AWS API / Doppler Weather Radar (DWR) NetCDF feeds |
| **250m Spatial Grid** | Generated 250m × 250m grid across KMC bounds (2,668 cells) | PostGIS spatial table with KMC administrative ward boundaries |
| **Topography (Elevation & Slope)** | Calibrated to Kolkata delta elevation (3m–10m ASL) | SRTM 30m / CartoDEM Digital Elevation Models (DEM) via GeoPandas |
| **Drainage & Canals** | Calibrated distances to Hooghly, Circular Canal, Adi Ganga | OpenStreetMap Overpass API (`waterway=canal/drain/river`) |
| **Built-up Density Index** | Calibrated urban impervious ratio (0.55 – 0.98) | Sentinel-2 NDBI (Normalized Difference Built-up Index) raster |
| **Critical Infrastructure (POIs)** | Curated geo-referenced Kolkata hospitals, flyovers, metros, pumps | OpenStreetMap Overpass API (`amenity=hospital/school`, `highway=primary/trunk`) |
| **Hooghly Tidal Levels** | Simulated CWC Hooghly river tidal level gauge (1.0m to 5.5m) | Central Water Commission (CWC) Garden Reach Telemetry |
| **ML Training Data** | Synthetic calibrated hydrological dataset (3,500 historical storm events) | Historical KMC drainage logs + IMD extreme weather archives |
| **SMS / IVR Dispatch** | Twilio & Fast2SMS API stub with real delivery receipt logging | Twilio SMS API / Fast2SMS Production Gateway keys |

---

## 🚀 Getting Started & Local Setup

### Prerequisites

* **Python 3.10+** (Tested on Python 3.14)
* **Node.js 18+** & **npm**

---

### 1. Running the Backend (FastAPI)

```bash
# Navigate to backend directory
cd backend

# (Optional) Create and activate virtual environment
python -m venv .venv
# On Windows:
.venv\Scripts\activate
# On Linux/macOS:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run backend automated test suite
python -m pytest -v

# Start FastAPI server (Listening on http://127.0.0.1:8000)
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

* Swagger API Documentation: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
* Health Check: [http://127.0.0.1:8000/](http://127.0.0.1:8000/)

---

### 2. Running the Frontend (React + Vite + Leaflet)

```bash
# Navigate to frontend directory
cd frontend

# Install npm packages
npm install

# Start Vite development server (Listening on http://127.0.0.1:5173)
npm run dev
```

* Dashboard UI: [http://127.0.0.1:5173/](http://127.0.0.1:5173/)

---

## 🎯 Key Dashboard Features

1. **250m GIS Command Map**:
   * Interactive Leaflet choropleth map showing 2,668 grid cells color-coded by flood risk (Green, Yellow, Orange, Red).
   * Hospital markers 🏥, Road markers 🛣️, Metro markers 🚇, and Pumping Station markers ⚙️ with **500m proximity buffer rings**.
   * Live IMD weather gauge badges with real-time precipitation gauges.
   * Basemap switcher (Dark Canvas, Satellite Imagery, OpenStreetMap).

2. **Cell Inspector Drawer**:
   * Click any 250m grid cell to inspect its live parameters.
   * **TreeSHAP Feature Contribution Waterfall Bar Chart** (Recharts) explaining exact hydrological drivers.
   * Nearest critical facilities within 500m with distance decay.
   * Mandated Municipal Action Plan generated by the deterministic rule engine.

3. **Disaster Simulation Studio**:
   * **Preset Scenarios:**
     * *Moderate Monsoon Baseline* (12 mm/hr)
     * *Central Kolkata Flash Cloudburst* (78 mm/hr over Thanthania & Amherst St — triggers instant Tier-1 alarm)
     * *Cyclone Amphan Extreme Event* (110 mm/hr + 4.8m Hooghly High Tide lock-gate closure)
     * *South Kolkata & Behala Outbreak* (82 mm/hr + Diamond Harbour Road bottleneck)
   * **Interactive Sliders:** Adjust rainfall intensity (0–150 mm/hr), tidal surge (1–5.5m), and pump efficiency (0–100%).
   * **Cloudburst Painter:** Click anywhere on the map to paint a 90 mm/hr localized storm over specific wards.

4. **Infrastructure Priority Ranking Matrix**:
   * Filterable table ranking top municipal sectors needing immediate mobile suction pump deployment and traffic diversions.

5. **Multi-Lingual Emergency SMS Broadcast**:
   * One-click emergency dispatch modal targeting Ward Councilors, Traffic Police, or Hospital Superintendents in English, Bengali (বাংলা), and Hindi (हिंदी) with delivery audit logging.

6. **Floating AI Disaster Assistant & Real-Time KPI Cards**:
   * Natural-language interactive assistant grounded in live telemetry data for instant ward and hospital queries.
   * Real-time KPI indicators for max rainfall rate, inundated cells count, hospitals at risk, and tidal lock-gate status.

---

## 🧪 Automated Tests

The repository includes a comprehensive `pytest` test suite:

```bash
cd backend
python -m pytest -v
```

* `test_tier1_alert_triggers_immediately_on_heavy_rain`: Verifies instant decoupled Tier-1 alert trigger (>64.5 mm/hr).
* `test_grid_engine_generates_250m_cells_in_kolkata`: Verifies 250m grid generation and topographical bounds.
* `test_waterlogging_ml_predicts_valid_probabilities`: Validates ML inference outputs calibrated probabilities (0.0 – 1.0).
* `test_shap_explainer_computes_feature_attribution`: Verifies SHAP feature attributions.
* `test_infrastructure_impact_engine_and_weights`: Verifies 500m proximity buffers and facility weights.
* `test_simulation_scenarios_and_dispatch`: Tests end-to-end scenario simulation and multi-lingual SMS delivery stubs.

---

## 👥 Smart India Hackathon 2026

* **Problem Statement:** SIH26071 (Hyperlocal Rainfall Early-Warning & Infrastructure Inundation Forecasting)
* **Theme:** Disaster Management
* **Reference Municipality:** Kolkata Municipal Corporation (KMC)
