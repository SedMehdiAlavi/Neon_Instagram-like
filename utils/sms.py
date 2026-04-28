import logging
from dataclasses import dataclass
from typing import Any

import requests
from django.conf import settings

logger = logging.getLogger(__name__)


class SMSSendError(Exception):
    pass


@dataclass(frozen=True)
class KavenegarOTPMessage:
    phone: str
    otp: str

    @property
    def receptor(self) -> str:
        return f"0{self.phone}" if not self.phone.startswith("0") else self.phone

    @property
    def text(self) -> str:
        return f"کد تایید ورود شما: {self.otp}"


class KavenegarOTPProvider:
    base_url = "https://api.kavenegar.com/v1"

    def __init__(
        self,
        api_key: str | None = None,
        sender: str | None = None,
        timeout: int | None = None,
    ) -> None:
        self.api_key = api_key or getattr(settings, "KAVENEGAR_API_KEY", "")
        self.sender = sender or getattr(settings, "KAVENEGAR_SENDER", "")
        self.timeout = timeout or getattr(settings, "KAVENEGAR_TIMEOUT", 20)

        if not self.api_key:
            raise SMSSendError("KAVENEGAR_API_KEY is not configured")

    def send_otp(self, phone: str, otp: str) -> None:
        message = KavenegarOTPMessage(phone=phone, otp=otp)

        payload = {
            "receptor": message.receptor,
            "message": message.text,
        }

        if self.sender:
            payload["sender"] = self.sender

        try:
            response = requests.post(
                self._send_url(),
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

    def _send_url(self) -> str:
        return f"{self.base_url}/{self.api_key}/sms/send.json"

    def _parse_response(self, response: requests.Response) -> dict[str, Any]:
        try:
            data = response.json()
        except ValueError as exc:
            logger.exception("Invalid Kavenegar JSON response")
            raise SMSSendError("Invalid Kavenegar response") from exc

        if not isinstance(data, dict):
            raise SMSSendError("Invalid Kavenegar response format")

        return data