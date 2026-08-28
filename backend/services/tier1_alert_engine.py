import time
import logging
from datetime import datetime
from typing import List, Dict, Optional
from core.config import settings
from core.event_bus import event_bus
from models.schemas import AlertItem, RainfallStation

logger = logging.getLogger("jaldrishti.tier1_alert")

class Tier1AlertEngine:
    """
    Tier-1 Fast Rainfall Early-Warning Alert Engine.
    Ultra-low latency (< 1ms) rule-based trigger decoupled from ML inference.
    Fires IMMEDIATELY when any station or zone crosses IMD Heavy Rainfall (>64.5 mm/hr).
    """
    def __init__(self):
        self.active_alerts: Dict[str, AlertItem] = {}
        self.alert_history: List[AlertItem] = []

    def evaluate_station_rainfall(self, station: RainfallStation) -> Optional[AlertItem]:
        """
        Instant deterministic threshold evaluation. Zero ML dependency.
        """
        start_time = time.perf_counter()
        rate = station.rainfall_rate_mm_hr
        
        # Check threshold
        if rate < settings.TIER1_HEAVY_RAINFALL_THRESHOLD_MM:
            # If rate dropped below threshold, remove active alert for this station if exists
            alert_id = f"ALERT-T1-{station.station_id}"
            if alert_id in self.active_alerts:
                self.active_alerts[alert_id].status = "Resolved"
                del self.active_alerts[alert_id]
            return None

        # Severity categorization according to IMD benchmarks
        if rate >= 115.5:
            severity = "CRITICAL"
            title = f"🔴 FLASH FLOOD CLOUDBURST WARNING: {station.station_name}"
            directive = "Activate Emergency Operations Center. Sound siren in low-lying wards. Halt subway/underpass traffic."
        elif rate >= 80.0:
            severity = "CRITICAL"
            title = f"🔴 SEVERE DOWNPOUR ALERT: {station.station_name}"
            directive = "Deploy high-capacity mobile suction pumps. Divert arterial traffic away from underpasses."
        else:
            severity = "HIGH"
            title = f"🟠 HEAVY RAINFALL EARLY-WARNING: {station.station_name}"
            directive = "Standby drainage pumping stations. Alert ward disaster response teams."

        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        alert_id = f"ALERT-T1-{station.station_id}"

        # Multi-lingual instant warnings
        text_en = (
            f"[IMD ALERT] Heavy rainfall detected at {station.station_name}: {rate:.1f} mm/hr "
            f"(Threshold: >{settings.TIER1_HEAVY_RAINFALL_THRESHOLD_MM} mm/hr). "
            f"Immediate localized waterlogging likely. {directive}"
        )
        text_bn = (
            f"[আইএমডি সতর্কবার্তা] {station.station_name}-এ ভারী বৃষ্টিপাত শনাক্ত হয়েছে: {rate:.1f} মিমি/ঘণ্টা। "
            f"তাত্ক্ষণিক জল জমার আশঙ্কা। {directive}"
        )
        text_hi = (
            f"[आईएमडी चेतावनी] {station.station_name} पर भारी वर्षा दर्ज की गई: {rate:.1f} मिमी/घंटा। "
            f"तत्काल जलभराव की संभावना। {directive}"
        )

        alert = AlertItem(
            alert_id=alert_id,
            tier="TIER_1_INSTANT",
            severity=severity,
            title=title,
            timestamp=now_str,
            trigger_metric="Rainfall Rate (mm/hr)",
            trigger_value=f"{rate:.1f} mm/hr",
            affected_wards=[station.station_name],
            affected_cells_count=1,
            action_directive=directive,
            text_en=text_en,
            text_bn=text_bn,
            text_hi=text_hi,
            status="Active"
        )

        self.active_alerts[alert_id] = alert
        self.alert_history.insert(0, alert)
        if len(self.alert_history) > 100:
            self.alert_history.pop()

        elapsed_ms = (time.perf_counter() - start_time) * 1000.0
        logger.info(f"⚡ Tier-1 Alert FIRED in {elapsed_ms:.3f} ms for {station.station_id} ({rate} mm/hr)")

        # Publish asynchronously to event bus if loop is running
        try:
            import asyncio
            loop = asyncio.get_running_loop()
            loop.create_task(event_bus.publish("alerts.tier1", alert.model_dump()))
        except RuntimeError:
            pass

        return alert

    def evaluate_all_stations(self, stations: List[RainfallStation]) -> List[AlertItem]:
        triggered = []
        for s in stations:
            alert = self.evaluate_station_rainfall(s)
            if alert:
                triggered.append(alert)
        return triggered

    def get_active_alerts(self) -> List[AlertItem]:
        return list(self.active_alerts.values())

    def get_alert_history(self) -> List[AlertItem]:
        return self.alert_history

tier1_alert_engine = Tier1AlertEngine()
