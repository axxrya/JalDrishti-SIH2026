import logging
from typing import Dict, Any, List
from models.schemas import AlertItem, ImpactRankedZone

logger = logging.getLogger("jaldrishti.nlp_formatter")

class NLPFormatterService:
    """
    NLP Alert Formatting Layer (LangChain / Structured Prompt Template Architecture).
    Converts deterministic rule-engine outputs into tailored, readable alert dispatches
    for specific municipal roles and languages without altering the underlying logic.
    """
    def format_sms_dispatch(
        self,
        alert: AlertItem,
        recipient_role: str,
        language: str = "en",
        custom_note: str = None
    ) -> str:
        """
        Formats specialized SMS / WhatsApp alert text for target stakeholder.
        """
        note_str = f" NOTE: {custom_note}" if custom_note else ""

        if recipient_role == "WARD_COUNCILORS":
            if language == "bn":
                return (
                    f"🚨 [কেএমসি জরুরি সতর্কতা - কাউন্সিলর স্পেশাল]\n"
                    f"সতর্কতা: {alert.title}\n"
                    f"প্রভাবিত ওয়ার্ড: {', '.join(alert.affected_wards[:4])}\n"
                    f"নির্দেশনা: {alert.action_directive}\n"
                    f"জরুরি কন্ট্রোল রুম: 033-2286-1212{note_str}"
                )
            elif language == "hi":
                return (
                    f"🚨 [केएमसी आपातकालीन चेतावनी - पार्षद विशेष]\n"
                    f"अलर्ट: {alert.title}\n"
                    f"प्रभावित वार्ड: {', '.join(alert.affected_wards[:4])}\n"
                    f"निर्देश: {alert.action_directive}\n"
                    f"कंट्रोल रूम: 033-2286-1212{note_str}"
                )
            else:
                return (
                    f"🚨 [KMC EOC ALERT - WARD COUNCILORS]\n"
                    f"Level: {alert.severity} | Ref: {alert.alert_id}\n"
                    f"Sector: {', '.join(alert.affected_wards[:4])}\n"
                    f"Directive: {alert.action_directive}\n"
                    f"Drainage Quick Response Team dispatched. KMC Control: 033-2286-1212{note_str}"
                )

        elif recipient_role == "TRAFFIC_POLICE":
            if language == "bn":
                return (
                    f"🚔 [কলকাতা ট্রাফিক পুলিশ - বন্যা সতর্কতা]\n"
                    f"স্থান: {', '.join(alert.affected_wards[:3])}\n"
                    f"কারণ: {alert.trigger_metric} = {alert.trigger_value}\n"
                    f"অ্যাকশন: ফ্লাইওভার ও আন্ডারপাসে ট্রাফিক ডাইভারশন করুন।{note_str}"
                )
            elif language == "hi":
                return (
                    f"🚔 [कोलकाता ट्रैफिक पुलिस - जलभराव अलर्ट]\n"
                    f"स्थान: {', '.join(alert.affected_wards[:3])}\n"
                    f"कारण: {alert.trigger_metric} = {alert.trigger_value}\n"
                    f"कार्रवाई: अंडरपास व जलमग्न मार्गों पर तुरंत ट्रैफिक डायवर्जन लागू करें।{note_str}"
                )
            else:
                return (
                    f"🚔 [KOLKATA TRAFFIC HQ - INUNDATION FLASH]\n"
                    f"Location: {', '.join(alert.affected_wards[:3])}\n"
                    f"Trigger: {alert.trigger_metric} = {alert.trigger_value}\n"
                    f"Traffic Directive: Immediate diversion for underpasses & arterial roads. Keep Green Ambulance Corridors open.{note_str}"
                )

        elif recipient_role == "HOSPITAL_SUPERINTENDENTS":
            if language == "bn":
                return (
                    f"🏥 [কেএমসি স্বাস্থ্য ও দুর্যোগ শাখা - হাসপাতাল অ্যালার্ট]\n"
                    f"সতর্কতা: নিকটবর্তী এলাকায় ভারী জল জমার সম্ভাবনা।\n"
                    f"নির্দেশনা: এমার্জেন্সি করিডোর সচল রাখুন। জেনারেটর ও বেসমেন্ট পাম্প স্ট্যান্ডবাই রাখুন।{note_str}"
                )
            else:
                return (
                    f"🏥 [KMC HEALTH & DISASTER CELL - HOSPITAL ADVISORY]\n"
                    f"Alert: Inundation threat within 500m hospital perimeter.\n"
                    f"Location: {', '.join(alert.affected_wards[:3])}\n"
                    f"Action: Keep ambulance access routes clear. Standby basement sump pumps and generator fuel.{note_str}"
                )

        else:  # General / Public
            if language == "bn":
                return alert.text_bn + note_str
            elif language == "hi":
                return alert.text_hi + note_str
            else:
                return alert.text_en + note_str

nlp_formatter = NLPFormatterService()
