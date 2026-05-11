from django.urls import include, path
from rest_framework.routers import DefaultRouter

from account.views.follow import FollowViewSet
from account.views.logout import LogoutAPIView
from account.views.otp import RequestOTPAPIView, VerifyOTPAPIView
from account.views.profile import ProfileViewSet

router = DefaultRouter()
router.register("profiles", ProfileViewSet, basename="profile")
router.register("follows", FollowViewSet, basename="follow")

urlpatterns = [
    path("request-otp/", RequestOTPAPIView.as_view(), name="request-otp"),
    path("verify-otp/", VerifyOTPAPIView.as_view(), name="verify-otp"),
    path("logout/", LogoutAPIView.as_view(), name="logout"),
    path("", include(router.urls)),
]