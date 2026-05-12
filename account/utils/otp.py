import math
import random
from dataclasses import dataclass

from django.conf import settings
from django.core.cache import cache
from django.utils import timezone

from account.utils.sms import OTPProvider, get_otp_provider


class OTPRateLimitError(Exception):
    pass


@dataclass(frozen=True)
class OTPPayload:
    otp: str
    expires_at: float
    attempts: int = 0

    def to_dict(self) -> dict:
        return {
            "otp": self.otp,
            "expires_at": self.expires_at,
            "attempts": self.attempts,
        }

    @classmethod
    def from_dict(cls, data: dict) -> "OTPPayload":
        return cls(
            otp=data["otp"],
            expires_at=float(data["expires_at"]),
            attempts=data.get("attempts", 0),
        )


class OTPService:
    cache_prefix = "otp"
    cooldown_prefix = "otp_cooldown"

    def __init__(
        self,
        ttl_seconds: int | None = None,
        max_attempts: int | None = None,
        resend_cooldown_seconds: int | None = None,
        sms_provider: OTPProvider | None = None,
    ) -> None:
        self.ttl_seconds = (
            ttl_seconds
            if ttl_seconds is not None
            else settings.OTP_TTL_SECONDS
        )
        self.max_attempts = (
            max_attempts
            if max_attempts is not None
            else settings.OTP_MAX_ATTEMPTS
        )
        self.resend_cooldown_seconds = (
            resend_cooldown_seconds
            if resend_cooldown_seconds is not None
            else settings.OTP_RESEND_COOLDOWN_SECONDS
        )
        self.sms_provider = sms_provider or get_otp_provider()

    def generate(self) -> str:
        return f"{random.randint(100000, 999999)}"

    def get_cache_key(self, phone: str) -> str:
        return f"{self.cache_prefix}:{phone}"

    def get_cooldown_key(self, phone: str) -> str:
        return f"{self.cooldown_prefix}:{phone}"

    def save(self, phone: str, otp: str) -> None:
        payload = OTPPayload(
            otp=otp,
            expires_at=self._now_timestamp() + self.ttl_seconds,
        )

        cache.set(
            self.get_cache_key(phone),
            payload.to_dict(),
            timeout=self.ttl_seconds,
        )

    def send(self, phone: str, otp: str) -> None:
        self.sms_provider.send_otp(phone=phone, otp=otp)

    def create_and_send(self, phone: str) -> None:
        self._ensure_can_send(phone)

        try:
            otp = self.generate()
            self.save(phone=phone, otp=otp)
            self._dispatch_otp(phone=phone, otp=otp)
        except Exception:
            cache.delete(self.get_cache_key(phone))
            cache.delete(self.get_cooldown_key(phone))
            raise

    def verify(self, phone: str, otp: str) -> bool:
        key = self.get_cache_key(phone)
        cached_payload = cache.get(key)

        if not cached_payload:
            return False

        payload = OTPPayload.from_dict(cached_payload)

        if self._is_expired(payload):
            cache.delete(key)
            return False

        if payload.attempts >= self.max_attempts:
            cache.delete(key)
            return False

        if payload.otp != otp:
            self._increase_attempts(phone=phone, payload=payload)
            return False

        cache.delete(key)
        return True

    def _dispatch_otp(self, phone: str, otp: str) -> None:
        if settings.DEBUG:
            self.send(phone=phone, otp=otp)
            return

        from account.tasks import send_otp_sms_task

        send_otp_sms_task.delay(phone=phone, otp=otp)

    def _increase_attempts(self, phone: str, payload: OTPPayload) -> None:
        remaining_ttl = self._remaining_ttl(payload)

        if remaining_ttl <= 0:
            cache.delete(self.get_cache_key(phone))
            return

        updated_payload = OTPPayload(
            otp=payload.otp,
            expires_at=payload.expires_at,
            attempts=payload.attempts + 1,
        )

        cache.set(
            self.get_cache_key(phone),
            updated_payload.to_dict(),
            timeout=remaining_ttl,
        )

    def _ensure_can_send(self, phone: str) -> None:
        is_allowed = cache.add(
            self.get_cooldown_key(phone),
            "1",
            timeout=self.resend_cooldown_seconds,
        )

        if not is_allowed:
            raise OTPRateLimitError("Please wait before requesting another OTP")

    def _remaining_ttl(self, payload: OTPPayload) -> int:
        return max(0, math.ceil(payload.expires_at - self._now_timestamp()))

    def _is_expired(self, payload: OTPPayload) -> bool:
        return self._remaining_ttl(payload) <= 0

    def _now_timestamp(self) -> float:
        return timezone.now().timestamp()