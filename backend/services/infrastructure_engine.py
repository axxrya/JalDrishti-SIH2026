import math
import logging
from typing import List, Dict, Any, Tuple
from models.schemas import (
    FacilityItem,
    NearbyFacilityInfo,
    ImpactRankedZone,
    CellFeature,
    MunicipalActionAdvisory
)
from core.config import settings

logger = logging.getLogger("jaldrishti.infrastructure_engine")

# Realistic Geo-referenced Critical Infrastructure POIs in Kolkata
KMC_CRITICAL_FACILITIES = [
    # Hospitals & Trauma Centers (Weight = 1.0, Buffer = 500m)
    {"id": "HOSP_SSKM", "name": "SSKM Hospital & IPGMER Trauma Care", "type": "hospital", "lat": 22.5398, "lon": 88.3425, "weight": 1.0, "ward": 71, "ward_name": "Bhowanipore", "contact": "Dr. S. Roy (MSVP)", "phone": "+91-33-2223-1589"},
    {"id": "HOSP_MEDCOL", "name": "Calcutta Medical College & Hospital", "type": "hospital", "lat": 22.5732, "lon": 88.3619, "weight": 1.0, "ward": 44, "ward_name": "College Street", "contact": "Dr. M. Banerjee (Superintendent)", "phone": "+91-33-2255-1620"},
    {"id": "HOSP_NRS", "name": "NRS Medical College & Hospital", "type": "hospital", "lat": 22.5630, "lon": 88.3712, "weight": 1.0, "ward": 50, "ward_name": "Sealdah", "contact": "Dr. P. Sen (Emergency)", "phone": "+91-33-2286-0033"},
    {"id": "HOSP_CNMC", "name": "Calcutta National Medical College (CNMC)", "type": "hospital", "lat": 22.5385, "lon": 88.3705, "weight": 1.0, "ward": 60, "ward_name": "Park Circus", "contact": "Dr. K. Das (MSVP)", "phone": "+91-33-2284-4834"},
    {"id": "HOSP_FORTIS", "name": "Fortis Hospital & Kidney Institute", "type": "hospital", "lat": 22.5180, "lon": 88.4010, "weight": 0.95, "ward": 107, "ward_name": "EM Bypass Anandapur", "contact": "Emergency Desk", "phone": "+91-33-6628-4444"},
    {"id": "HOSP_RGKAR", "name": "R.G. Kar Medical College & Hospital", "type": "hospital", "lat": 22.6045, "lon": 88.3740, "weight": 1.0, "ward": 5, "ward_name": "Shyambazar Belgachia", "contact": "Dr. T. Ghosh", "phone": "+91-33-2555-7656"},
    {"id": "HOSP_VIDYASAGAR", "name": "Vidyasagar State General Hospital", "type": "hospital", "lat": 22.4965, "lon": 88.3145, "weight": 0.95, "ward": 120, "ward_name": "Behala", "contact": "Superintendent Office", "phone": "+91-33-2397-2200"},

    # Major Arterial Roads, Flyovers & Interchanges (Weight = 0.85, Buffer = 350m)
    {"id": "ROAD_MAA_FLY", "name": "Maa Flyover (Park Circus 7-Point Ramp)", "type": "major_road", "lat": 22.5410, "lon": 88.3685, "weight": 0.88, "ward": 64, "ward_name": "Park Circus", "contact": "Kolkata Traffic Police Control", "phone": "1073"},
    {"id": "ROAD_AJC_BOSE", "name": "AJC Bose Road / Exide Crossing Corridor", "type": "major_road", "lat": 22.5405, "lon": 88.3470, "weight": 0.85, "ward": 70, "ward_name": "Exide Rabindra Sadan", "contact": "South Traffic Guard", "phone": "+91-33-2283-2020"},
    {"id": "ROAD_CENTRAL_AVE", "name": "Central Avenue (CR Ave - MG Rd Jn)", "type": "major_road", "lat": 22.5810, "lon": 88.3605, "weight": 0.85, "ward": 39, "ward_name": "MG Road Bowbazar", "contact": "North Traffic Guard", "phone": "+91-33-2241-1122"},
    {"id": "ROAD_EM_BYPASS", "name": "EM Bypass (Science City - Ruby Jn)", "type": "major_road", "lat": 22.5370, "lon": 88.3970, "weight": 0.85, "ward": 57, "ward_name": "Science City Corridor", "contact": "East Traffic Guard", "phone": "+91-33-2442-9988"},
    {"id": "ROAD_DH_BEHALA", "name": "Diamond Harbour Rd (Behala Chowrasta)", "type": "major_road", "lat": 22.4935, "lon": 88.3175, "weight": 0.82, "ward": 121, "ward_name": "Behala Chowrasta", "contact": "Diamond Harbour Traffic Guard", "phone": "+91-33-2468-1234"},
    {"id": "ROAD_VIP_ULTA", "name": "VIP Road - Ultadanga Hudco Underpass", "type": "major_road", "lat": 22.5950, "lon": 88.3890, "weight": 0.85, "ward": 14, "ward_name": "Ultadanga", "contact": "Ultadanga Traffic Guard", "phone": "+91-33-2356-7890"},

    # Metro Stations & Transit Hubs (Weight = 0.80, Buffer = 400m)
    {"id": "METRO_ESPLANADE", "name": "Esplanade Metro Interchange (Blue/Green Line)", "type": "metro", "lat": 22.5645, "lon": 88.3518, "weight": 0.82, "ward": 46, "ward_name": "Esplanade", "contact": "Metro Rail Station Master", "phone": "+91-33-2226-5500"},
    {"id": "METRO_SHYAM", "name": "Shyambazar Metro Station Hub", "type": "metro", "lat": 22.6015, "lon": 88.3715, "weight": 0.80, "ward": 10, "ward_name": "Shyambazar 5-Point", "contact": "Metro Control Desk", "phone": "+91-33-2554-1200"},
    {"id": "METRO_SEALDAH", "name": "Sealdah Railway & Metro Terminal", "type": "metro", "lat": 22.5670, "lon": 88.3725, "weight": 0.85, "ward": 49, "ward_name": "Sealdah", "contact": "Eastern Railway Emergency", "phone": "+91-33-2350-3535"},
    {"id": "METRO_RABINDRA", "name": "Rabindra Sadan Metro Station", "type": "metro", "lat": 22.5380, "lon": 88.3460, "weight": 0.78, "ward": 71, "ward_name": "Exide", "contact": "Station Master", "phone": "+91-33-2223-7744"},

    # Drainage Pumping Stations & Power Infra (Weight = 0.95, Buffer = 400m)
    {"id": "PUMP_PALMERS", "name": "Palmer's Bridge Central Pumping HQ", "type": "pumping_station", "lat": 22.5655, "lon": 88.3755, "weight": 0.95, "ward": 55, "ward_name": "Sealdah Outfall", "contact": "Executive Engineer KMC Drainage", "phone": "+91-33-2286-1212"},
    {"id": "PUMP_BALLYGUNGE", "name": "Ballygunge Drainage Pumping Station", "type": "pumping_station", "lat": 22.5315, "lon": 88.3655, "weight": 0.95, "ward": 68, "ward_name": "Ballygunge", "contact": "Station Superintendent KMC", "phone": "+91-33-2475-4422"},
    {"id": "PUMP_MOMINPORE", "name": "Mominpore Drainage Pumping Station", "type": "pumping_station", "lat": 22.5275, "lon": 88.3245, "weight": 0.92, "ward": 78, "ward_name": "Mominpore", "contact": "KMC Drainage Desk", "phone": "+91-33-2449-3311"},
    {"id": "GRID_CESC_CENTRAL", "name": "CESC Central Receiving Substation", "type": "power_substation", "lat": 22.5690, "lon": 88.3565, "weight": 0.90, "ward": 47, "ward_name": "Princep Street", "contact": "CESC Emergency Dispatch", "phone": "1912"},

    # Schools & College Flood Shelters (Weight = 0.70, Buffer = 500m)
    {"id": "SCH_XAVIERS", "name": "St. Xavier's College Campus", "type": "school", "lat": 22.5485, "lon": 88.3560, "weight": 0.70, "ward": 63, "ward_name": "Park Street", "contact": "Campus Administrator", "phone": "+91-33-2255-1100"},
    {"id": "SCH_SCOTTISH", "name": "Scottish Church College Campus", "type": "school", "lat": 22.5890, "lon": 88.3670, "weight": 0.70, "ward": 26, "ward_name": "Hedua", "contact": "Principal Office", "phone": "+91-33-2350-3862"},
    {"id": "SCH_JADAVPUR", "name": "Jadavpur University Main Campus", "type": "school", "lat": 22.4990, "lon": 88.3710, "weight": 0.72, "ward": 93, "ward_name": "Jadavpur", "contact": "Estate Office", "phone": "+91-33-2414-6666"},
]

class InfrastructureEngine:
    """
    Critical Infrastructure Inundation Impact Engine.
    Evaluates spatial intersection with 500m buffers of hospitals, schools, and roads,
    calculates Impact Score, and ranks priority municipal response zones.
    """
    def __init__(self):
        self.facilities: List[FacilityItem] = []
        self._initialize_facilities()

    def _initialize_facilities(self):
        for f in KMC_CRITICAL_FACILITIES:
            self.facilities.append(FacilityItem(
                id=f["id"],
                name=f["name"],
                facility_type=f["type"],
                lat=f["lat"],
                lon=f["lon"],
                criticality_weight=f["weight"],
                ward_no=f["ward"],
                ward_name=f["ward_name"],
                contact_person=f.get("contact"),
                contact_phone=f.get("phone")
            ))
        logger.info(f"Loaded {len(self.facilities)} critical infrastructure POIs across Kolkata.")

    def _haversine_distance_m(self, lat1: float, lon1: float, lat2: float, lon2: float) -> float:
        R = 6371000.0
        dlat = math.radians(lat2 - lat1)
        dlon = math.radians(lon2 - lon1)
        a = (math.sin(dlat / 2.0) ** 2 +
             math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
             math.sin(dlon / 2.0) ** 2)
        c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
        return R * c

    def get_all_facilities(self) -> List[FacilityItem]:
        return self.facilities

    def calculate_cell_impact(self, cell: CellFeature) -> Tuple[float, List[NearbyFacilityInfo]]:
        """
        Calculates Impact Score = Flood Probability * sum(Facility Criticality * Distance Decay)
        for all facilities within buffer radius (500m for hospitals/schools, 350m for roads).
        """
        impact_score = 0.0
        nearby: List[NearbyFacilityInfo] = []

        for fac in self.facilities:
            dist = self._haversine_distance_m(cell.center_lat, cell.center_lon, fac.lat, fac.lon)
            
            # Determine buffer radius based on facility type
            if fac.facility_type in ["hospital", "school"]:
                max_buffer = settings.IMPACT_BUFFER_RADIUS_METERS  # 500m
            elif fac.facility_type == "major_road":
                max_buffer = settings.ROAD_BUFFER_RADIUS_METERS    # 350m
            else:
                max_buffer = 400.0

            if dist <= max_buffer:
                # Linear proximity decay: 1.0 at 0m, 0.5 at max_buffer
                decay = 1.0 - (0.5 * (dist / max_buffer))
                weighted_contribution = cell.flood_probability * fac.criticality_weight * decay
                impact_score += weighted_contribution

                nearby.append(NearbyFacilityInfo(
                    facility_id=fac.id,
                    name=fac.name,
                    facility_type=fac.facility_type,
                    distance_m=round(dist, 1),
                    criticality_weight=fac.criticality_weight,
                    lat=fac.lat,
                    lon=fac.lon
                ))

        impact_score = round(impact_score, 3)
        return impact_score, nearby

    def rank_all_cells(self, cells: List[CellFeature]) -> List[ImpactRankedZone]:
        """
        Computes impact scores for all cells and ranks them in descending order of municipal priority.
        """
        ranked_zones: List[ImpactRankedZone] = []

        for cell in cells:
            score, nearby = self.calculate_cell_impact(cell)
            cell.impact_score = score
            cell.nearby_facilities_count = len(nearby)

            if cell.flood_probability > 0.15 or len(nearby) > 0:
                advisories = self._generate_advisories_for_cell(cell, nearby)
                ranked_zones.append(ImpactRankedZone(
                    cell_id=cell.cell_id,
                    ward_name=cell.ward_name,
                    ward_no=cell.ward_no,
                    center_lat=cell.center_lat,
                    center_lon=cell.center_lon,
                    flood_probability=cell.flood_probability,
                    impact_score=score,
                    risk_level=cell.risk_level,
                    nearby_facilities=nearby,
                    advisories=advisories
                ))

        # Sort by Impact Score descending, then flood probability
        ranked_zones.sort(key=lambda z: (z.impact_score, z.flood_probability), reverse=True)

        # Assign rank indices
        for i, zone in enumerate(ranked_zones):
            cell_obj = next((c for c in cells if c.cell_id == zone.cell_id), None)
            if cell_obj:
                cell_obj.impact_rank = i + 1

        return ranked_zones

    def _generate_advisories_for_cell(self, cell: CellFeature, nearby: List[NearbyFacilityInfo]) -> List[MunicipalActionAdvisory]:
        advisories: List[MunicipalActionAdvisory] = []
        has_hospital = any(f.facility_type == "hospital" for f in nearby)
        has_road = any(f.facility_type == "major_road" for f in nearby)
        has_metro = any(f.facility_type == "metro" for f in nearby)
        has_pump = any(f.facility_type == "pumping_station" for f in nearby)

        if cell.flood_probability >= 0.70:
            if has_hospital:
                advisories.append(MunicipalActionAdvisory(
                    action_type="HOSPITAL_CORRIDOR",
                    priority="IMMEDIATE",
                    target_unit="KMC Health & Disaster Cell + Traffic Police",
                    directive=f"Deploy flood barriers and establish Green Ambulance Corridor around {cell.ward_name}.",
                    resource_needed="2x 1000 GPM Mobile Diesel Pumps + Sandbag Levees"
                ))
            if has_road:
                advisories.append(MunicipalActionAdvisory(
                    action_type="TRAFFIC_DIVERSION",
                    priority="IMMEDIATE",
                    target_unit="Kolkata Traffic Police Control Room",
                    directive=f"Issue instant road inundation advisory. Divert heavy vehicles away from {cell.ward_name}.",
                    resource_needed="Traffic Diversion Signage + Traffic Guard Mobilization"
                ))
            advisories.append(MunicipalActionAdvisory(
                action_type="PUMP_DEPLOYMENT",
                priority="IMMEDIATE",
                target_unit="KMC Drainage Dept (Palmer's Bridge / Ballygunge HQ)",
                directive=f"Start all auxiliary diesel pump units in Ward {cell.ward_no} ({cell.ward_name}).",
                resource_needed="3x Heavy Sump Pumps + Quick Response Drainage Gang"
            ))
        elif cell.flood_probability >= 0.40:
            advisories.append(MunicipalActionAdvisory(
                action_type="PUMP_DEPLOYMENT",
                priority="HIGH",
                target_unit="KMC Drainage Ward Sub-station",
                directive=f"Clear gully pits and monitor outfall sluice gates in {cell.ward_name}.",
                resource_needed="Gully Pit Cleaner Vehicle + Standby Pump Crew"
            ))
        return advisories

infrastructure_engine = InfrastructureEngine()
