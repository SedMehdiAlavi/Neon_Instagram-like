
from django.urls import path

from account.views import (
    RequestOTPAPIView, VerifyOTPAPIView,
    ProfileListCreateAPIView, ProfileDetailAPIView,
    LogoutAPIView,
)

urlpatterns = [
    path("request-otp/", RequestOTPAPIView.as_view(), name="request-otp"),
    path("verify-otp/", VerifyOTPAPIView.as_view(), name="verify-otp"),
    path("logout/", LogoutAPIView.as_view(), name="logout"),
    path("profile/", ProfileListCreateAPIView.as_view(), name="profile-list-create"),
    path("profile/<int:id", ProfileDetailAPIView.as_view(), name="profile-detail"),
]