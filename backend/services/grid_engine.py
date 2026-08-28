import math
import logging
from typing import List, Dict, Any, Tuple
from core.config import settings
from models.schemas import CellFeature

logger = logging.getLogger("jaldrishti.grid_engine")

# Real-world KMC Ward & Locality reference profiles for Kolkata
KMC_LOCALITY_PROFILES = [
    {"name": "Thanthania Kalibari / College St", "ward": 40, "lat": 22.5805, "lon": 88.3645, "base_elev": 3.4, "imperv": 0.94, "drain_dist": 650},
    {"name": "Amherst Street / MG Road", "ward": 37, "lat": 22.5760, "lon": 88.3710, "base_elev": 3.6, "imperv": 0.92, "drain_dist": 700},
    {"name": "Central Ave / Bowbazar", "ward": 47, "lat": 22.5680, "lon": 88.3590, "base_elev": 4.1, "imperv": 0.95, "drain_dist": 850},
    {"name": "Park Street / Camac St", "ward": 63, "lat": 22.5510, "lon": 88.3530, "base_elev": 4.8, "imperv": 0.88, "drain_dist": 950},
    {"name": "Ballygunge Circular / Park Circus", "ward": 68, "lat": 22.5360, "lon": 88.3680, "base_elev": 4.5, "imperv": 0.86, "drain_dist": 400},
    {"name": "SSKM Hospital / Bhowanipore", "ward": 71, "lat": 22.5390, "lon": 88.3440, "base_elev": 5.2, "imperv": 0.85, "drain_dist": 1100},
    {"name": "Khidirpur / Port Docks", "ward": 75, "lat": 22.5320, "lon": 88.3220, "base_elev": 4.0, "imperv": 0.82, "drain_dist": 250},
    {"name": "Behala Chowrasta / Diamond Harbour Rd", "ward": 120, "lat": 22.4950, "lon": 88.3180, "base_elev": 3.8, "imperv": 0.87, "drain_dist": 1200},
    {"name": "Taratala / Majerhat", "ward": 81, "lat": 22.5120, "lon": 88.3240, "base_elev": 4.3, "imperv": 0.85, "drain_dist": 600},
    {"name": "Ultadanga / Circular Canal", "ward": 13, "lat": 22.5930, "lon": 88.3840, "base_elev": 4.2, "imperv": 0.89, "drain_dist": 180},
    {"name": "Shyambazar / Cossipore", "ward": 10, "lat": 22.6020, "lon": 88.3710, "base_elev": 4.9, "imperv": 0.90, "drain_dist": 350},
    {"name": "Topsia / EM Bypass", "ward": 58, "lat": 22.5440, "lon": 88.3910, "base_elev": 3.5, "imperv": 0.78, "drain_dist": 300},
    {"name": "Kasba / Ruby Hospital Corridor", "ward": 67, "lat": 22.5180, "lon": 88.3960, "base_elev": 4.0, "imperv": 0.83, "drain_dist": 500},
    {"name": "Jadavpur / Prince Anwar Shah Rd", "ward": 92, "lat": 22.4980, "lon": 88.3680, "base_elev": 5.5, "imperv": 0.84, "drain_dist": 900},
    {"name": "Girish Park / Burrabazar", "ward": 25, "lat": 22.5850, "lon": 88.3580, "base_elev": 4.4, "imperv": 0.96, "drain_dist": 750},
    {"name": "Esplanade / Dharmatala", "ward": 46, "lat": 22.5640, "lon": 88.3520, "base_elev": 4.7, "imperv": 0.94, "drain_dist": 800}
]

class GridEngine:
    """
    Manages the 250m x 250m spatial grid overlaid on Kolkata Municipal Corporation.
    Calculates cell coordinates, topographic attributes, drainage proximity,
    built-up density, and spatial bounding boxes.
    """
    def __init__(self):
        self.cells: Dict[str, CellFeature] = {}
        self.grid_geojson: Dict[str, Any] = {}
        self.rows: int = 0
        self.cols: int = 0
        self._initialize_grid()

    def _haversine_distance_m(self, lat1: float, lon1: float, lat2: float, lon2: float) -> float:
        R = 6371000.0  # Earth radius in meters
        dlat = math.radians(lat2 - lat1)
        dlon = math.radians(lon2 - lon1)
        a = (math.sin(dlat / 2.0) ** 2 +
             math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
             math.sin(dlon / 2.0) ** 2)
        c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
        return R * c

    def _initialize_grid(self):
        logger.info("Initializing Kolkata 250m x 250m spatial grid...")
        
        # 1 degree latitude is approx 111,000 meters
        # 1 degree longitude at lat 22.5 deg is approx 111,000 * cos(22.5) ≈ 102,500 meters
        delta_lat = settings.GRID_CELL_SIZE_METERS / 111000.0
        delta_lon = settings.GRID_CELL_SIZE_METERS / 102500.0

        min_lat, max_lat = settings.KMC_BOUNDS_MIN_LAT, settings.KMC_BOUNDS_MAX_LAT
        min_lon, max_lon = settings.KMC_BOUNDS_MIN_LON, settings.KMC_BOUNDS_MAX_LON

        self.rows = int(math.ceil((max_lat - min_lat) / delta_lat))
        self.cols = int(math.ceil((max_lon - min_lon) / delta_lon))

        geojson_features = []

        for r in range(self.rows):
            cell_lat_min = min_lat + r * delta_lat
            cell_lat_max = min(cell_lat_min + delta_lat, max_lat)
            center_lat = (cell_lat_min + cell_lat_max) / 2.0

            for c in range(self.cols):
                cell_lon_min = min_lon + c * delta_lon
                cell_lon_max = min(cell_lon_min + delta_lon, max_lon)
                center_lon = (cell_lon_min + cell_lon_max) / 2.0

                cell_id = f"KMC-G_{r:02d}_{c:02d}"

                # Associate cell with closest locality profile
                closest_profile = min(
                    KMC_LOCALITY_PROFILES,
                    key=lambda p: (center_lat - p["lat"]) ** 2 + (center_lon - p["lon"]) ** 2
                )
                dist_to_profile = self._haversine_distance_m(center_lat, center_lon, closest_profile["lat"], closest_profile["lon"])

                # Synthetic terrain synthesis anchored to Kolkata geomorphic parameters
                # Slight micro-topographic elevation variance based on grid offset
                elev_noise = math.sin(r * 0.4) * 0.4 + math.cos(c * 0.5) * 0.3
                cell_elev = max(2.8, round(closest_profile["base_elev"] + elev_noise, 2))
                
                # Slope gradient (%): Kolkata is predominantly 0.2% - 1.6% flat delta
                cell_slope = round(0.3 + abs(math.sin(r * 0.7 + c * 0.3)) * 1.1, 2)
                
                # Built up impervious surface index (0.0 to 1.0)
                cell_imperv = round(min(0.98, max(0.55, closest_profile["imperv"] + (math.sin(c * 0.8) * 0.04))), 2)
                
                # Distance to nearest drainage / canal / river (meters)
                # Hooghly river runs on the west (lon ~ 88.31-88.33), Circular Canal runs north/east
                dist_hooghly = self._haversine_distance_m(center_lat, center_lon, center_lat, 88.315)
                dist_to_drain = min(
                    closest_profile["drain_dist"] + (dist_to_profile * 0.15),
                    dist_hooghly,
                    1500.0
                )
                dist_to_drain = round(dist_to_drain, 1)

                # Soil permeability: Clay-silt alluvial (low 0.15 to 0.40)
                soil_perm = round(0.35 - (cell_imperv * 0.2), 2)

                cell_feature = CellFeature(
                    cell_id=cell_id,
                    row=r,
                    col=c,
                    center_lat=round(center_lat, 5),
                    center_lon=round(center_lon, 5),
                    bbox=[round(cell_lon_min, 5), round(cell_lat_min, 5), round(cell_lon_max, 5), round(cell_lat_max, 5)],
                    ward_name=closest_profile["name"],
                    ward_no=closest_profile["ward"],
                    elevation_m=cell_elev,
                    slope_pct=cell_slope,
                    dist_to_drain_m=dist_to_drain,
                    built_up_density=cell_imperv,
                    soil_permeability=soil_perm,
                    rainfall_1h_mm=0.0,
                    rainfall_3h_mm=0.0,
                    tide_level_m=2.2,  # Normal Hooghly baseline tide (meters)
                    pump_capacity_status=1.0,  # 100% operational
                    flood_probability=0.05,
                    risk_level="LOW",
                    impact_score=0.0,
                    nearby_facilities_count=0
                )

                self.cells[cell_id] = cell_feature

                # Build GeoJSON Polygon feature
                polygon_coords = [
                    [cell_lon_min, cell_lat_min],
                    [cell_lon_max, cell_lat_min],
                    [cell_lon_max, cell_lat_max],
                    [cell_lon_min, cell_lat_max],
                    [cell_lon_min, cell_lat_min]
                ]

                geojson_features.append({
                    "type": "Feature",
                    "id": cell_id,
                    "geometry": {
                        "type": "Polygon",
                        "coordinates": [polygon_coords]
                    },
                    "properties": cell_feature.model_dump()
                })

        self.grid_geojson = {
            "type": "FeatureCollection",
            "features": geojson_features
        }
        logger.info(f"Generated {len(self.cells)} grid cells (250m x 250m) across Kolkata.")

    def get_all_cells(self) -> List[CellFeature]:
        return list(self.cells.values())

    def get_cell(self, cell_id: str) -> Optional[CellFeature]:
        return self.cells.get(cell_id)

    def get_geojson(self) -> Dict[str, Any]:
        # Refresh properties in GeoJSON
        for feature in self.grid_geojson["features"]:
            cell_id = feature["id"]
            if cell_id in self.cells:
                feature["properties"] = self.cells[cell_id].model_dump()
        return self.grid_geojson

grid_engine = GridEngine()
