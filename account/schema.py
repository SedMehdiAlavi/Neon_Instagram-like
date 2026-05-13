from drf_spectacular.utils import (
    OpenApiExample,
    OpenApiParameter,
    OpenApiResponse,
    extend_schema,
    extend_schema_view,
)

from account.serializers import (
    APIMessageSerializer,
    FollowCreateSerializer,
    FollowSerializer,
    FollowUserSerializer,
    JWTLoginResponseSerializer,
    LogoutSerializer,
    OTPSerializer,
    ProfileListSerializer,
    ProfileRetrieveSerializer,
    ProfileUpdateSerializer,
)
from account.views.follow import FollowViewSet
from account.views.logout import LogoutAPIView
from account.views.otp import RequestOTPAPIView, VerifyOTPAPIView
from account.views.profile import ProfileViewSet


extend_schema_view(
    post=extend_schema(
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
)(RequestOTPAPIView)


extend_schema_view(
    post=extend_schema(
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
)(VerifyOTPAPIView)


extend_schema_view(
    post=extend_schema(
        tags=["Auth"],
        summary="Logout",
        description="Blacklist the given refresh token.",
        request=LogoutSerializer,
        responses={
            204: OpenApiResponse(description="Logged out successfully."),
            400: APIMessageSerializer,
        },
    )
)(LogoutAPIView)


extend_schema_view(
    list=extend_schema(
        tags=["Profiles"],
        summary="List profiles",
        responses=ProfileListSerializer(many=True),
    ),
    retrieve=extend_schema(
        tags=["Profiles"],
        summary="Retrieve profile",
        responses=ProfileRetrieveSerializer,
    ),
    create=extend_schema(exclude=True),
    update=extend_schema(
        tags=["Profiles"],
        summary="Update profile",
        request=ProfileUpdateSerializer,
        responses=ProfileRetrieveSerializer,
    ),
    partial_update=extend_schema(
        tags=["Profiles"],
        summary="Partially update profile",
        request=ProfileUpdateSerializer,
        responses=ProfileRetrieveSerializer,
    ),
    destroy=extend_schema(exclude=True),
)(ProfileViewSet)


extend_schema_view(
    list=extend_schema(
        tags=["Follows"],
        summary="List my following users",
        responses=FollowUserSerializer(many=True),
    ),
    create=extend_schema(
        tags=["Follows"],
        summary="Follow user",
        request=FollowCreateSerializer,
        responses={201: FollowSerializer, 200: FollowSerializer},
    ),
    retrieve=extend_schema(exclude=True),
    update=extend_schema(exclude=True),
    partial_update=extend_schema(exclude=True),
    destroy=extend_schema(
        tags=["Follows"],
        summary="Unfollow user",
        responses={
            204: OpenApiResponse(description="User unfollowed successfully."),
            404: OpenApiResponse(description="Follow relation not found."),
        },
    ),
    my_followers=extend_schema(
        tags=["Follows"],
        summary="List my followers",
        responses=FollowUserSerializer(many=True),
    ),
    followers=extend_schema(
        tags=["Follows"],
        summary="List user followers",
        parameters=[
            OpenApiParameter(
                name="user_id",
                type=int,
                location=OpenApiParameter.PATH,
                required=True,
            ),
        ],
        responses=FollowUserSerializer(many=True),
    ),
    following=extend_schema(
        tags=["Follows"],
        summary="List users followed by user",
        parameters=[
            OpenApiParameter(
                name="user_id",
                type=int,
                location=OpenApiParameter.PATH,
                required=True,
            ),
        ],
        responses=FollowUserSerializer(many=True),
    ),
)(FollowViewSet)