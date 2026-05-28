from django.shortcuts import get_object_or_404
from rest_framework import mixins, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet

from account.models import Profile
from account.permissions import IsProfileOwnerOrReadOnly
from account.serializers import (
    ProfileCreateSerializer,
    ProfileListSerializer,
    ProfilePublicRetrieveSerializer,
    ProfileRetrieveSerializer,
    ProfileUpdateSerializer,
)
from account.utils.visibility import visible_profile_q


class ProfileViewSet(
    mixins.CreateModelMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    GenericViewSet,
):
    permission_classes = [IsAuthenticated, IsProfileOwnerOrReadOnly]
    http_method_names = ["get", "post", "put", "patch", "head", "options"]

    def get_queryset(self):
        return (
            Profile.objects
            .filter(is_active=True)
            .filter(visible_profile_q(self.request.user))
            .select_related("user")
            .order_by("-created_at")
        )

    def get_serializer_class(self):
        if self.action == "create":
            return ProfileCreateSerializer

        if self.action == "list":
            return ProfileListSerializer

        if self.action in ("update", "partial_update"):
            return ProfileUpdateSerializer

        return ProfileRetrieveSerializer

    @action(
        detail=False,
        methods=["get", "post", "put", "patch"],
        url_path="me",
    )
    def me(self, request):
        profile = Profile.objects.select_related("user").filter(user=request.user).first()

        if request.method == "GET":
            if not profile:
                return Response(
                    {"detail": "Profile has not been created yet."},
                    status=status.HTTP_404_NOT_FOUND,
                )

            serializer = ProfileRetrieveSerializer(
                profile,
                context=self.get_serializer_context(),
            )
            return Response(serializer.data)

        if request.method == "POST":
            if profile:
                return Response(
                    {"detail": "Profile already exists."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            serializer = ProfileCreateSerializer(
                data=request.data,
                context=self.get_serializer_context(),
            )
            serializer.is_valid(raise_exception=True)
            profile = serializer.save()

            output_serializer = ProfileRetrieveSerializer(
                profile,
                context=self.get_serializer_context(),
            )
            return Response(output_serializer.data, status=status.HTTP_201_CREATED)

        if not profile:
            return Response(
                {"detail": "Profile has not been created yet."},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = ProfileUpdateSerializer(
            profile,
            data=request.data,
            partial=request.method == "PATCH",
            context=self.get_serializer_context(),
        )
        serializer.is_valid(raise_exception=True)
        profile = serializer.save()

        output_serializer = ProfileRetrieveSerializer(
            profile,
            context=self.get_serializer_context(),
        )

        return Response(output_serializer.data, status=status.HTTP_200_OK)

    @action(
        detail=False,
        methods=["get"],
        url_path=r"user/(?P<user_id>\d+)",
    )
    def by_user(self, request, user_id=None):
        profile = get_object_or_404(
            Profile.objects.select_related("user").filter(is_active=True),
            user_id=user_id,
        )

        serializer = ProfilePublicRetrieveSerializer(
            profile,
            context=self.get_serializer_context(),
        )

        return Response(serializer.data)