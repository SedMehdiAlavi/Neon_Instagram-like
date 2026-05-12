from django.conf import settings
from django.contrib.auth import get_user_model
from drf_spectacular.utils import OpenApiExample, OpenApiResponse, extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from account.serializers import APIMessageSerializer, JWTLoginResponseSerializer, OTPSerializer
from account.utils import OTPRateLimitError, OTPService
from account.utils import SMSSendError

User = get_user_model()


class RequestOTPAPIView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "otp_request"

    @extend_schema(
        tags=["Auth"],
        summary="Request OTP",
        description="Send an OTP code to the given phone number.",
        request=OTPSerializer,
        responses={
            200: OpenApiResponse(description="OTP sent successfully."),
            429: APIMessageSerializer,
            503: APIMessageSerializer,
        },
        examples=[
            OpenApiExample(
                "Request OTP",
                value={"phone": "9123456789"},
                request_only=True,
            ),
        ],
    )
    def post(self, request):
        serializer = OTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        phone = serializer.validated_data["phone"]

        try:
            OTPService().create_and_send(phone=phone)
        except OTPRateLimitError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )
        except SMSSendError as exc:
            detail = str(exc) if settings.DEBUG else "Failed to send OTP"

            return Response(
                {"detail": detail},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        return Response(status=status.HTTP_200_OK)


class VerifyOTPAPIView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "otp_verify"

    @extend_schema(
        tags=["Auth"],
        summary="Verify OTP",
        description="Verify OTP and return JWT access and refresh tokens.",
        request=OTPSerializer,
        responses={
            200: JWTLoginResponseSerializer,
            400: APIMessageSerializer,
        },
        examples=[
            OpenApiExample(
                "Verify OTP",
                value={"phone": "9123456789", "otp": "123456"},
                request_only=True,
            ),
        ],
    )
    def post(self, request):
        serializer = OTPSerializer(data=request.data, require_otp=True)
        serializer.is_valid(raise_exception=True)

        phone = serializer.validated_data["phone"]
        otp = serializer.validated_data["otp"]

        if not OTPService().verify(phone=phone, otp=otp):
            return Response(
                {"detail": "Invalid or expired OTP"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user, _ = User.objects.get_or_create(phone=phone)
        refresh = RefreshToken.for_user(user)

        return Response(
            {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": {
                    "id": user.id,
                    "phone": user.phone,
                },
            },
            status=status.HTTP_200_OK,
        )