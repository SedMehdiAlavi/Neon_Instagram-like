from django.contrib.auth import get_user_model
from django.db import IntegrityError
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import (
    OpenApiParameter,
    OpenApiResponse,
    extend_schema,
    extend_schema_view,
)
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.exceptions import MethodNotAllowed
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from account.models import Follow
from account.serializers import (
    FollowCreateSerializer,
    FollowSerializer,
    FollowUserSerializer,
)

User = get_user_model()


@extend_schema_view(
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
        summary="List user followings",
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
)
class FollowViewSet(ModelViewSet):
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "delete", "head", "options"]
    lookup_field = "to_user_id"
    lookup_url_kwarg = "to_user_id"

    def get_queryset(self):
        return (
            Follow.objects
            .filter(from_user=self.request.user)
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
        return User.objects.select_related("profile").order_by("-created_at")

    def list(self, request, *args, **kwargs):
        queryset = self.get_users_queryset().filter(
            id__in=Follow.objects.filter(
                from_user=request.user,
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

    def retrieve(self, request, *args, **kwargs):
        raise MethodNotAllowed("GET")

    def update(self, request, *args, **kwargs):
        raise MethodNotAllowed("PUT")

    def partial_update(self, request, *args, **kwargs):
        raise MethodNotAllowed("PATCH")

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
            ).values("from_user_id")
        )

        return self._paginated_user_response(queryset)

    @action(
        detail=False,
        methods=["get"],
        url_path=r"users/(?P<user_id>\d+)/followers",
    )
    def followers(self, request, user_id=None):
        get_object_or_404(User, id=user_id)

        queryset = self.get_users_queryset().filter(
            id__in=Follow.objects.filter(
                to_user_id=user_id,
            ).values("from_user_id")
        )

        return self._paginated_user_response(queryset)

    @action(
        detail=False,
        methods=["get"],
        url_path=r"users/(?P<user_id>\d+)/following",
    )
    def following(self, request, user_id=None):
        get_object_or_404(User, id=user_id)

        queryset = self.get_users_queryset().filter(
            id__in=Follow.objects.filter(
                from_user_id=user_id,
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