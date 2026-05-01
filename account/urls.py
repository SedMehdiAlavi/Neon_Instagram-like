
from django.urls import path

from account.views import (
    RequestOTPAPIView, VerifyOTPAPIView,
    ProfileListAPIView, ProfileDetailAPIView,
    LogoutAPIView,
)

urlpatterns = [
    path("request-otp/", RequestOTPAPIView.as_view(), name="request-otp"),
    path("verify-otp/", VerifyOTPAPIView.as_view(), name="verify-otp"),
    path("logout/", LogoutAPIView.as_view(), name="logout"),
    path("profile/", ProfileListAPIView.as_view(), name="profile-list"),
    path("profile/<int:pk>/", ProfileDetailAPIView.as_view(), name="profile-detail"),
    
]