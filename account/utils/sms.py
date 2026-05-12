from dataclasses import dataclass
from typing import Any, Protocol

import requests
from django.conf import settings


import logging

logger = logging.getLogger(__name__)

class SMSSendError(Exception):
    pass


class OTPProvider(Protocol):
    def send_otp(self, phone: str, otp: str) -> None:
        pass


@dataclass(frozen=True)
class KavenegarOTPMessage:
    phone: str
    otp: str

    @property
    def receptor(self) -> str:
        return f"0{self.phone}" if not self.phone.startswith("0") else self.phone


class DebugOTPProvider:
    def send_otp(self, phone: str, otp: str) -> None:
        print(f"DEBUG OTP for {phone}: {otp}")


class KavenegarOTPProvider:
    base_url = "https://api.kavenegar.com/v1"

    def __init__(
        self,
        api_key: str | None = None,
        template: str | None = None,
        timeout: int | None = None,
    ) -> None:
        self.api_key = api_key or getattr(settings, "KAVENEGAR_API_KEY", "")
        self.template = template or getattr(settings, "KAVENEGAR_OTP_TEMPLATE", "")
        self.timeout = timeout or getattr(settings, "KAVENEGAR_TIMEOUT", 20)

        if not self.api_key:
            raise SMSSendError("KAVENEGAR_API_KEY is not configured")

        if not self.template:
            raise SMSSendError("KAVENEGAR_OTP_TEMPLATE is not configured")

    def send_otp(self, phone: str, otp: str) -> None:
        message = KavenegarOTPMessage(phone=phone, otp=otp)

        payload = {
            "receptor": message.receptor,
            "template": self.template,
            "token": message.otp,
            "type": "sms",
        }

        try:
            response = requests.post(
                self._lookup_url(),
                data=payload,
                timeout=self.timeout,
            )
            data = self._parse_response(response)
        except requests.RequestException as exc:
            logger.exception("Kavenegar connection error")
            raise SMSSendError("Kavenegar connection error") from exc

        status_code = data.get("return", {}).get("status")
        message_text = data.get("return", {}).get("message", "Unknown error")

        if status_code != 200:
            logger.error("Kavenegar API error %s: %s", status_code, message_text)
            raise SMSSendError(f"Kavenegar API error {status_code}: {message_text}")

    def _lookup_url(self) -> str:
        return f"{self.base_url}/{self.api_key}/verify/lookup.json"

    def _parse_response(self, response: requests.Response) -> dict[str, Any]:
        try:
            data = response.json()
        except ValueError as exc:
            logger.exception("Invalid Kavenegar JSON response")
            raise SMSSendError("Invalid Kavenegar response") from exc

        if not isinstance(data, dict):
            raise SMSSendError("Invalid Kavenegar response format")

        return data


def get_otp_provider() -> OTPProvider:
    if settings.DEBUG:
        return DebugOTPProvider()

    return KavenegarOTPProvider()