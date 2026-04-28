
from django.urls import path

from account.views import RequestOTPAPIView, VerifyOTPAPIView

urlpatterns = [
    path("request-otp/", RequestOTPAPIView.as_view(), name="request-otp"),
    path("verify-otp/", VerifyOTPAPIView.as_view(), name="verify-otp"),
]