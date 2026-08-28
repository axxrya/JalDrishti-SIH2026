import math
import logging
from datetime import datetime
from typing import List, Dict, Optional
from models.schemas import RainfallStation, RainfallIngestRequest
from core.config import settings

logger = logging.getLogger("jaldrishti.rainfall_service")

DEFAULT_KMC_AWS_STATIONS = [
    {"station_id": "IMD_ALIPORE", "name": "Alipore IMD Observatory", "lat": 22.5330, "lon": 88.3330, "rate": 14.5, "accum_1h": 14.5, "accum_3h": 22.0},
    {"station_id": "IMD_DUMDUM", "name": "Dum Dum Airport IMD", "lat": 22.6450, "lon": 88.4350, "rate": 18.0, "accum_1h": 18.0, "accum_3h": 28.0},
    {"station_id": "KMC_BALLYGUNGE", "name": "Ballygunge Pumping Stn AWS", "lat": 22.5320, "lon": 88.3650, "rate": 22.0, "accum_1h": 22.0, "accum_3h": 34.0},
    {"station_id": "KMC_PALMERS_BR", "name": "Palmer's Bridge Drainage HQ AWS", "lat": 22.5650, "lon": 88.3750, "rate": 28.0, "accum_1h": 28.0, "accum_3h": 41.0},
    {"station_id": "KMC_MOMINPORE", "name": "Mominpore Drainage Sensor", "lat": 22.5280, "lon": 88.3240, "rate": 16.0, "accum_1h": 16.0, "accum_3h": 25.0},
    {"station_id": "KMC_BEHALA", "name": "Behala Chowrasta Rain Gauge", "lat": 22.4920, "lon": 88.3150, "rate": 19.5, "accum_1h": 19.5, "accum_3h": 30.0},
    {"station_id": "KMC_COSSIPORE", "name": "Cossipore North Rain Gauge", "lat": 22.6100, "lon": 88.3700, "rate": 12.0, "accum_1h": 12.0, "accum_3h": 18.5},
    {"station_id": "KMC_TOPSIA", "name": "Topsia Outfall Telemetry", "lat": 22.5450, "lon": 88.3900, "rate": 24.0, "accum_1h": 24.0, "accum_3h": 36.0},
]

class RainfallService:
    """
    Manages hyperlocal rainfall observations from IMD AWS stations and radar simulation.
    Performs Inverse Distance Weighting (IDW) spatial interpolation to calculate
    hyperlocal precipitation per 250m grid cell.
    """
    def __init__(self):
        self.stations: Dict[str, RainfallStation] = {}
        self._initialize_stations()

    def _initialize_stations(self):
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        for s in DEFAULT_KMC_AWS_STATIONS:
            is_heavy = s["rate"] >= settings.TIER1_HEAVY_RAINFALL_THRESHOLD_MM
            is_burst = s["rate"] >= 80.0
            station = RainfallStation(
                station_id=s["station_id"],
                station_name=s["name"],
                lat=s["lat"],
                lon=s["lon"],
                rainfall_rate_mm_hr=s["rate"],
                rainfall_1h_mm=s["accum_1h"],
                rainfall_3h_mm=s["accum_3h"],
                is_heavy=is_heavy,
                is_cloudburst=is_burst,
                status="Active",
                last_updated=now_str
            )
            self.stations[station.station_id] = station
        logger.info(f"Initialized {len(self.stations)} Kolkata AWS rainfall stations.")

    def get_all_stations(self) -> List[RainfallStation]:
        return list(self.stations.values())

    def get_station(self, station_id: str) -> Optional[RainfallStation]:
        return self.stations.get(station_id)

    def ingest_rainfall(self, payload: RainfallIngestRequest) -> RainfallStation:
        """Ingest real-time rainfall data from an AWS or simulated sensor"""
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        station_id = payload.station_id or "INGEST_SIM"
        
        rate = payload.rainfall_rate_mm_hr
        accum_1h = payload.rainfall_1h_mm if payload.rainfall_1h_mm is not None else rate
        accum_3h = payload.rainfall_3h_mm if payload.rainfall_3h_mm is not None else (rate * 1.6)
        
        is_heavy = rate >= settings.TIER1_HEAVY_RAINFALL_THRESHOLD_MM
        is_burst = rate >= 80.0

        if station_id in self.stations:
            station = self.stations[station_id]
            station.rainfall_rate_mm_hr = rate
            station.rainfall_1h_mm = accum_1h
            station.rainfall_3h_mm = accum_3h
            station.is_heavy = is_heavy
            station.is_cloudburst = is_burst
            station.last_updated = now_str
        else:
            station = RainfallStation(
                station_id=station_id,
                station_name=payload.station_name or f"Telemetry Sensor {station_id}",
                lat=payload.lat or 22.5600,
                lon=payload.lon or 88.3600,
                rainfall_rate_mm_hr=rate,
                rainfall_1h_mm=accum_1h,
                rainfall_3h_mm=accum_3h,
                is_heavy=is_heavy,
                is_cloudburst=is_burst,
                status="Active",
                last_updated=now_str
            )
            self.stations[station_id] = station

        logger.info(f"Ingested rainfall for {station_id}: {rate} mm/hr (Heavy: {is_heavy})")
        return station

    def update_all_stations_rate(self, multiplier: float, hotspot_lat: Optional[float] = None, hotspot_lon: Optional[float] = None, burst_amount: float = 0.0):
        """Batch update stations for weather scenario simulations"""
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        for s in self.stations.values():
            base_rate = s.rainfall_rate_mm_hr
            if hotspot_lat and hotspot_lon:
                # Add gaussian burst around hotspot
                dist_sq = (s.lat - hotspot_lat) ** 2 + (s.lon - hotspot_lon) ** 2
                boost = burst_amount * math.exp(-dist_sq / 0.002)
                new_rate = round(base_rate * multiplier + boost, 1)
            else:
                new_rate = round(base_rate * multiplier, 1)

            s.rainfall_rate_mm_hr = max(0.0, new_rate)
            s.rainfall_1h_mm = round(s.rainfall_rate_mm_hr * 0.95, 1)
            s.rainfall_3h_mm = round(s.rainfall_rate_mm_hr * 1.5, 1)
            s.is_heavy = s.rainfall_rate_mm_hr >= settings.TIER1_HEAVY_RAINFALL_THRESHOLD_MM
            s.is_cloudburst = s.rainfall_rate_mm_hr >= 80.0
            s.last_updated = now_str

    def interpolate_cell_rainfall(self, lat: float, lon: float) -> Tuple[float, float, float]:
        """
        Inverse Distance Weighting (IDW) interpolation from nearest AWS stations.
        Returns: (rainfall_rate_mm_hr, rainfall_1h_mm, rainfall_3h_mm)
        """
        weights = []
        rates = []
        acc1 = []
        acc3 = []
        p = 2.0  # power parameter for IDW

        for s in self.stations.values():
            d = math.sqrt((lat - s.lat) ** 2 + (lon - s.lon) ** 2)
            if d < 1e-5:
                return (s.rainfall_rate_mm_hr, s.rainfall_1h_mm, s.rainfall_3h_mm)
            w = 1.0 / (d ** p)
            weights.append(w)
            rates.append(s.rainfall_rate_mm_hr)
            acc1.append(s.rainfall_1h_mm)
            acc3.append(s.rainfall_3h_mm)

        total_w = sum(weights)
        if total_w == 0:
            return (15.0, 15.0, 25.0)

        interp_rate = round(sum(w * r for w, r in zip(weights, rates)) / total_w, 2)
        interp_1h = round(sum(w * a for w, a in zip(weights, acc1)) / total_w, 2)
        interp_3h = round(sum(w * a for w, a in zip(weights, acc3)) / total_w, 2)
        return (interp_rate, interp_1h, interp_3h)

rainfall_service = RainfallService()
