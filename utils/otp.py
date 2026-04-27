import random
from dataclasses import dataclass

from django.conf import settings
from django.core.cache import cache


@dataclass(frozen=True)
class OTPPayload:
    otp: str
    attempts: int = 0

    def to_dict(self) -> dict:
        return {
            "otp": self.otp,
            "attempts": self.attempts,
        }

    @classmethod
    def from_dict(cls, data: dict) -> "OTPPayload":
        return cls(
            otp=data["otp"],
            attempts=data.get("attempts", 0),
        )




class OTPService:
    cache_prefix = "otp"

    def __init__(
        self,
        ttl_seconds: int | None = None,
        max_attempts: int | None = None,
    ) -> None:
        self.ttl_seconds = ttl_seconds or settings.OTP_TTL_SECONDS
        self.max_attempts = max_attempts or settings.OTP_MAX_ATTEMPTS

    def generate(self) -> str:
        return f"{random.randint(100000, 999999)}"

    def get_cache_key(self, phone: str) -> str:
        return f"{self.cache_prefix}:{phone}"

    def save(self, phone: str, otp: str) -> None:
        payload = OTPPayload(otp=otp)
        cache.set(
            self.get_cache_key(phone),
            payload.to_dict(),
            timeout=self.ttl_seconds,
        )

    def send(self, phone: str, otp: str) -> None:
        print(f"OTP for {phone}: {otp}")

    def create_and_send(self, phone: str) -> str:
        otp = self.generate()
        self.save(phone=phone, otp=otp)
        self.send(phone=phone, otp=otp)
        return otp

    def verify(self, phone: str, otp: str) -> bool:
        key = self.get_cache_key(phone)
        cached_payload = cache.get(key)

        if not cached_payload:
            return False

        payload = OTPPayload.from_dict(cached_payload)

        if payload.attempts >= self.max_attempts:
            cache.delete(key)
            return False

        if payload.otp != otp:
            self._increase_attempts(phone=phone, payload=payload)
            return False

        cache.delete(key)
        return True

    def _increase_attempts(self, phone: str, payload: OTPPayload) -> None:
        updated_payload = OTPPayload(
            otp=payload.otp,
            attempts=payload.attempts + 1,
        )

        cache.set(
            self.get_cache_key(phone),
            updated_payload.to_dict(),
            timeout=self.ttl_seconds,
        )