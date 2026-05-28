from django.contrib.auth import get_user_model
from django.db import IntegrityError
from django.shortcuts import get_object_or_404
from rest_framework import mixins, status
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet

from account.models import Follow
from account.serializers import (
    FollowCreateSerializer,
    FollowSerializer,
    FollowUserSerializer,
)
from account.utils.visibility import can_view_user_content

User = get_user_model()


class FollowViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    mixins.DestroyModelMixin,
    GenericViewSet,
):
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "delete", "head", "options"]
    lookup_field = "to_user_id"
    lookup_url_kwarg = "to_user_id"

    def get_queryset(self):
        return (
            Follow.objects
            .filter(
                from_user=self.request.user,
                to_user__profile__is_active=True,
            )
            .select_related(
                "from_user",
                "from_user__profile",
                "to_user",
                "to_user__profile",
            )
            .order_by("-created_at")
        )

    def get_serializer_class(self):
        if self.action == "create":
            return FollowCreateSerializer

        if self.action in ("list", "my_followers", "followers", "following"):
            return FollowUserSerializer

        return FollowSerializer

    def get_users_queryset(self):
        return (
            User.objects
            .filter(profile__is_active=True)
            .select_related("profile")
            .order_by("-created_at")
        )

    def ensure_can_view_user_lists(self, target_user):
        if not can_view_user_content(self.request.user, target_user):
            raise PermissionDenied(
                "This account is private. Follow this user to view followers and following."
            )

    def list(self, request, *args, **kwargs):
        queryset = self.get_users_queryset().filter(
            id__in=Follow.objects.filter(
                from_user=request.user,
                to_user__profile__is_active=True,
            ).values("to_user_id")
        )

        return self._paginated_user_response(queryset)

    def create(self, request, *args, **kwargs):
        serializer = FollowCreateSerializer(
            data=request.data,
            context=self.get_serializer_context(),
        )
        serializer.is_valid(raise_exception=True)

        to_user = serializer.validated_data["to_user"]

        try:
            follow, created = Follow.objects.get_or_create(
                from_user=request.user,
                to_user=to_user,
            )
        except IntegrityError:
            follow = Follow.objects.get(
                from_user=request.user,
                to_user=to_user,
            )
            created = False

        output_serializer = FollowSerializer(
            follow,
            context=self.get_serializer_context(),
        )

        return Response(
            output_serializer.data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )

    def destroy(self, request, *args, **kwargs):
        follow = self.get_object()
        follow.delete()

        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(
        detail=False,
        methods=["get"],
        url_path="followers",
    )
    def my_followers(self, request):
        queryset = self.get_users_queryset().filter(
            id__in=Follow.objects.filter(
                to_user=request.user,
                from_user__profile__is_active=True,
            ).values("from_user_id")
        )

        return self._paginated_user_response(queryset)

    @action(
        detail=False,
        methods=["get"],
        url_path=r"users/(?P<user_id>\d+)/followers",
    )
    def followers(self, request, user_id=None):
        target_user = get_object_or_404(
            User.objects.select_related("profile"),
            id=user_id,
            profile__is_active=True,
        )

        self.ensure_can_view_user_lists(target_user)

        queryset = self.get_users_queryset().filter(
            id__in=Follow.objects.filter(
                to_user_id=user_id,
                from_user__profile__is_active=True,
            ).values("from_user_id")
        )

        return self._paginated_user_response(queryset)

    @action(
        detail=False,
        methods=["get"],
        url_path=r"users/(?P<user_id>\d+)/following",
    )
    def following(self, request, user_id=None):
        target_user = get_object_or_404(
            User.objects.select_related("profile"),
            id=user_id,
            profile__is_active=True,
        )

        self.ensure_can_view_user_lists(target_user)

        queryset = self.get_users_queryset().filter(
            id__in=Follow.objects.filter(
                from_user_id=user_id,
                to_user__profile__is_active=True,
            ).values("to_user_id")
        )

        return self._paginated_user_response(queryset)

    def _paginated_user_response(self, queryset):
        page = self.paginate_queryset(queryset)

        if page is not None:
            serializer = FollowUserSerializer(
                page,
                many=True,
                context=self.get_serializer_context(),
            )
            return self.get_paginated_response(serializer.data)

        serializer = FollowUserSerializer(
            queryset,
            many=True,
            context=self.get_serializer_context(),
        )

        return Response(serializer.data)