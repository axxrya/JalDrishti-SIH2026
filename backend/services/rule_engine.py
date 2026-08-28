import logging
from datetime import datetime
from typing import List, Dict, Any, Optional
from models.schemas import AlertItem, CellFeature, ImpactRankedZone

logger = logging.getLogger("jaldrishti.rule_engine")

class DeterministicRuleEngine:
    """
    Deterministic Disaster Response Rule Engine.
    All operational directives and alert state transitions are computed via
    guaranteed, deterministic rule trees (zero hallucination risk).
    """
    def evaluate_system_state(
        self,
        tier1_alerts: List[AlertItem],
        ranked_zones: List[ImpactRankedZone],
        cells: List[CellFeature]
    ) -> List[AlertItem]:
        """
        Synthesizes active Tier-1 instant alerts and Tier-2 ML high-impact inundations
        into prioritized municipal action bulletins.
        """
        all_alerts: List[AlertItem] = []
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        # 1. Include all active Tier-1 instant alerts
        all_alerts.extend(tier1_alerts)

        # 2. Evaluate Tier-2 High-Impact Inundations (Impact Score >= 0.70 or Flood Prob >= 0.70)
        severe_zones = [z for z in ranked_zones if z.impact_score >= 0.70 or z.flood_probability >= 0.70]
        
        if severe_zones:
            top_zone = severe_zones[0]
            affected_wards = list(set(z.ward_name for z in severe_zones[:6]))
            hospital_names = []
            road_names = []

            for z in severe_zones[:4]:
                for f in z.nearby_facilities:
                    if f.facility_type == "hospital":
                        hospital_names.append(f.name)
                    elif f.facility_type == "major_road":
                        road_names.append(f.name)

            hospital_text = f" Critical access threatened at: {', '.join(set(hospital_names[:2]))}." if hospital_names else ""
            road_text = f" Major road waterlogging expected along: {', '.join(set(road_names[:2]))}." if road_names else ""

            tier2_alert = AlertItem(
                alert_id=f"ALERT-T2-WATERLOG-{datetime.now().strftime('%H%M%S')}",
                tier="TIER_2_WATERLOGGING_ML",
                severity="CRITICAL" if len(severe_zones) > 3 else "HIGH",
                title=f"🚨 CRITICAL INFRASTRUCTURE FLOOD RISK: {len(severe_zones)} High-Impact Sectors",
                timestamp=now_str,
                trigger_metric="Max Impact Score",
                trigger_value=f"{top_zone.impact_score:.2f} (Prob: {int(top_zone.flood_probability*100)}%)",
                affected_wards=affected_wards,
                affected_cells_count=len(severe_zones),
                action_directive=(
                    f"Deploy heavy mobile suction pumps to {top_zone.ward_name} and adjacent sectors.{hospital_text}{road_text} "
                    f"Establish emergency green corridor for emergency response vehicles."
                ),
                text_en=(
                    f"[KMC INUNDATION WARNING] High flood risk predicted across {len(severe_zones)} grid sectors in {', '.join(affected_wards[:3])}. "
                    f"Impact Score: {top_zone.impact_score:.2f}.{hospital_text}{road_text} "
                    f"Municipal response teams mobilized."
                ),
                text_bn=(
                    f"[কেএমসি বন্যা সতর্কতা] {', '.join(affected_wards[:3])}-এর {len(severe_zones)}টি গ্রিড জোনে প্রবল জল জমার সম্ভাবনা। "
                    f"হাসপাতাল ও প্রধান সড়কে বিশেষ নজরদারি ও পাম্প মোতায়েন করা হচ্ছে।"
                ),
                text_hi=(
                    f"[केएमसी जलभराव चेतावनी] {', '.join(affected_wards[:3])} में {len(severe_zones)} ग्रिड क्षेत्रों में भारी जलभराव की संभावना। "
                    f"अस्पतालों और मुख्य सड़कों के लिए आपातकालीन पंप व ट्रैफिक डायवर्जन सक्रिय।"
                ),
                status="Active"
            )
            all_alerts.append(tier2_alert)

        return all_alerts

rule_engine = DeterministicRuleEngine()
