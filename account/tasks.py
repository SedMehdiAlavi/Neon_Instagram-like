from celery import shared_task
from django.core.cache import cache

from account.utils.sms import KavenegarOTPProvider


OTP_CACHE_PREFIX = "otp"
OTP_COOLDOWN_PREFIX = "otp_cooldown"


def _get_otp_cache_key(phone: str) -> str:
    return f"{OTP_CACHE_PREFIX}:{phone}"


def _get_otp_cooldown_key(phone: str) -> str:
    return f"{OTP_COOLDOWN_PREFIX}:{phone}"


def _clear_otp_state(phone: str) -> None:
    cache.delete(_get_otp_cache_key(phone))
    cache.delete(_get_otp_cooldown_key(phone))
    
    
@shared_task(
    bind=True,
    max_retries=3,
    name="account.send_otp_sms",
)
def send_otp_sms_task(self, phone: str, otp: str) -> None:
    try:
        KavenegarOTPProvider().send_otp(phone=phone, otp=otp)
    except Exception as exc:
        if self.request.retries >= self.max_retries:
            _clear_otp_state(phone)
            raise

        countdown = 10 * (self.request.retries + 1)
        raise self.retry(exc=exc, countdown=countdown)