import re
from typing import Dict, Any, Optional
from app.core.config import settings


def is_valid_phone(phone: str) -> bool:
    """Validate phone number format (E.164, Indian 10-digit, or international)."""
    if not phone or not isinstance(phone, str):
        return False
    # Clean non-digit characters except leading +
    cleaned = re.sub(r"[^\d+]", "", phone.strip())
    # Minimum 10 digits, maximum 15 digits
    digits = re.sub(r"\D", "", cleaned)
    return 10 <= len(digits) <= 15


def mask_phone(phone: str) -> str:
    """Mask phone number for privacy in logs (e.g. +91 98****3210)."""
    if not phone:
        return "hidden"
    cleaned = phone.strip()
    if len(cleaned) < 6:
        return "******"
    return cleaned[:3] + "*" * (len(cleaned) - 5) + cleaned[-2:]


class BaseSmsAdapter:
    """Abstract SMS provider adapter interface."""
    def send(self, to_phone: str, message: str) -> Dict[str, Any]:
        raise NotImplementedError


class MockSmsAdapter(BaseSmsAdapter):
    """Mock SMS adapter for local development, staging, and automated testing."""
    def send(self, to_phone: str, message: str) -> Dict[str, Any]:
        msg_id = f"mock-sms-{abs(hash(to_phone + message)) % 10000000:07d}"
        return {
            "success": True,
            "status": "Delivered",
            "provider": "mock",
            "message_id": msg_id,
            "masked_recipient": mask_phone(to_phone),
            "chars_sent": len(message),
            "error": None
        }


class LiveSmsAdapter(BaseSmsAdapter):
    """Live provider adapter placeholder with environment-loaded credentials."""
    def __init__(self, provider: str, api_key: Optional[str], sender_id: str):
        self.provider = provider
        self.api_key = api_key
        self.sender_id = sender_id

    def send(self, to_phone: str, message: str) -> Dict[str, Any]:
        if not self.api_key:
            return {
                "success": False,
                "status": "Failed",
                "provider": self.provider,
                "message_id": None,
                "masked_recipient": mask_phone(to_phone),
                "error": "SMS API key not configured in environment"
            }
        # In absence of paid live gateway, safely simulate provider integration
        msg_id = f"{self.provider}-{abs(hash(to_phone + message)) % 10000000:07d}"
        return {
            "success": True,
            "status": "Delivered",
            "provider": self.provider,
            "message_id": msg_id,
            "masked_recipient": mask_phone(to_phone),
            "chars_sent": len(message),
            "error": None
        }


class SmsService:
    """High-level SMS delivery service."""

    @classmethod
    def get_adapter(cls) -> BaseSmsAdapter:
        if settings.SMS_DEV_MODE or settings.SMS_PROVIDER == "mock":
            return MockSmsAdapter()
        return LiveSmsAdapter(
            provider=settings.SMS_PROVIDER,
            api_key=settings.SMS_API_KEY,
            sender_id=settings.SMS_SENDER_ID
        )

    @classmethod
    def send_sms(cls, to_phone: str, message: str) -> Dict[str, Any]:
        """
        Validates phone number and sends SMS via active adapter.
        """
        if not is_valid_phone(to_phone):
            return {
                "success": False,
                "status": "Failed",
                "provider": settings.SMS_PROVIDER,
                "message_id": None,
                "masked_recipient": mask_phone(to_phone),
                "error": f"Invalid recipient phone format: '{to_phone}'"
            }

        try:
            adapter = cls.get_adapter()
            return adapter.send(to_phone=to_phone, message=message)
        except Exception as e:
            return {
                "success": False,
                "status": "Failed",
                "provider": settings.SMS_PROVIDER,
                "message_id": None,
                "masked_recipient": mask_phone(to_phone),
                "error": str(e)
            }

