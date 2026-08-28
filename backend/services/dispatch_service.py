import uuid
import logging
from datetime import datetime
from typing import List, Dict, Any, Optional
from models.schemas import SMSDispatchRequest, SMSDispatchResult, AlertItem
from services.nlp_formatter import nlp_formatter
from core.config import settings

logger = logging.getLogger("jaldrishti.dispatch_service")

# Realistic stakeholder recipient registry for Kolkata Municipal Corporation
KMC_STAKEHOLDER_DIRECTORY = {
    "WARD_COUNCILORS": [
        {"name": "Sri A. Ghosh", "role": "Ward 40 Councilor (Thanthania/College St)", "phone": "+91-98300-11221", "area": "College Street"},
        {"name": "Smt. S. Mukherjee", "role": "Ward 37 Councilor (Amherst St)", "phone": "+91-98300-33442", "area": "Amherst Street"},
        {"name": "Sri R. Chatterjee", "role": "Ward 63 Councilor (Park Street)", "phone": "+91-98300-55663", "area": "Park Street / Camac St"},
        {"name": "Sri P. Roy", "role": "Ward 71 Councilor (Bhowanipore/SSKM)", "phone": "+91-98300-77884", "area": "SSKM / Bhowanipore"},
        {"name": "Smt. M. Sen", "role": "Ward 120 Councilor (Behala Chowrasta)", "phone": "+91-98300-99005", "area": "Behala"},
        {"name": "Sri T. Halder", "role": "Ward 58 Councilor (Topsia/EM Bypass)", "phone": "+91-98300-22336", "area": "Topsia"},
    ],
    "TRAFFIC_POLICE": [
        {"name": "DC Traffic HQ", "role": "Kolkata Police Lalbazar Control", "phone": "+91-33-2214-3644", "area": "Citywide"},
        {"name": "OC North Traffic Guard", "role": "MG Road / Central Ave Guard", "phone": "+91-98366-00101", "area": "North / Central"},
        {"name": "OC South Traffic Guard", "role": "Exide / Park Circus Guard", "phone": "+91-98366-00202", "area": "South / Park Circus"},
        {"name": "OC Diamond Harbour Guard", "role": "Behala Traffic Post", "phone": "+91-98366-00303", "area": "South West"},
    ],
    "HOSPITAL_SUPERINTENDENTS": [
        {"name": "Medical Superintendent", "role": "SSKM Hospital IPGMER", "phone": "+91-98311-10001", "area": "Bhowanipore"},
        {"name": "MSVP Office", "role": "Calcutta Medical College", "phone": "+91-98311-20002", "area": "College Street"},
        {"name": "Emergency In-Charge", "role": "NRS Medical College", "phone": "+91-98311-30003", "area": "Sealdah"},
        {"name": "Disaster Coordinator", "role": "CNMC Park Circus", "phone": "+91-98311-40004", "area": "Park Circus"},
    ],
    "DRAINAGE_DEP": [
        {"name": "Executive Engineer (Drainage)", "role": "Palmer's Bridge Pumping HQ", "phone": "+91-98301-44556", "area": "Central Outfall"},
        {"name": "Station Superintendent", "role": "Ballygunge Drainage Station", "phone": "+91-98301-77889", "area": "South Outfall"},
        {"name": "Sluice Gate Officer", "role": "Hooghly Lock-Gates Control", "phone": "+91-98301-99112", "area": "Riverfront"},
    ]
}

class DispatchService:
    """
    Simulated SMS / WhatsApp / IVR Alert Dispatch Service.
    Integrates with Twilio and Fast2SMS stubs, logs delivery receipts,
    and supports multi-lingual role-targeted emergency broadcasting.
    """
    def __init__(self):
        self.dispatch_history: List[SMSDispatchResult] = []

    def dispatch_alert(
        self,
        alert: AlertItem,
        recipient_type: str,
        language: str = "en",
        custom_note: Optional[str] = None
    ) -> SMSDispatchResult:
        """
        Dispatches targeted emergency notifications to stakeholders.
        """
        dispatch_id = f"DISP-{uuid.uuid4().hex[:8].upper()}"
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        # Select target directory
        if recipient_type == "ALL":
            recipients = []
            for group in KMC_STAKEHOLDER_DIRECTORY.values():
                recipients.extend(group)
        else:
            recipients = KMC_STAKEHOLDER_DIRECTORY.get(recipient_type, KMC_STAKEHOLDER_DIRECTORY["WARD_COUNCILORS"])

        # Format message via NLP formatter
        formatted_message = nlp_formatter.format_sms_dispatch(
            alert=alert,
            recipient_role=recipient_type if recipient_type != "ALL" else "WARD_COUNCILORS",
            language=language,
            custom_note=custom_note
        )

        # In a production environment with valid API keys:
        # if settings.FAST2SMS_API_KEY != "mock_fast2sms_api_key":
        #     httpx.post("https://www.fast2sms.com/dev/bulkV2", ...)
        # elif settings.TWILIO_ACCOUNT_SID != "AC_mock_sih2026_account_sid":
        #     twilio_client.messages.create(...)

        recipients_sample = [
            {"name": r["name"], "role": r["role"], "phone": r["phone"]}
            for r in recipients[:4]
        ]

        result = SMSDispatchResult(
            dispatch_id=dispatch_id,
            alert_id=alert.alert_id,
            recipients_count=len(recipients),
            channel="SMS & WhatsApp Gateway (Twilio/Fast2SMS Stub)",
            status="Delivered (Simulated)",
            timestamp=now_str,
            message_preview=formatted_message,
            recipients_sample=recipients_sample
        )

        self.dispatch_history.insert(0, result)
        if len(self.dispatch_history) > 100:
            self.dispatch_history.pop()

        logger.info(f"Broadcast alert {alert.alert_id} to {len(recipients)} recipients ({recipient_type})")
        return result

    def get_dispatch_history(self) -> List[SMSDispatchResult]:
        return self.dispatch_history

dispatch_service = DispatchService()
