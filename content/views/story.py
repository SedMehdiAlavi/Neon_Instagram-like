from datetime import timedelta

from django.db.models import Q
from django.utils import timezone
from drf_spectacular.utils import (
    OpenApiParameter,
    OpenApiResponse,
    extend_schema,
    extend_schema_view,
)
from rest_framework.decorators import action
from rest_framework.exceptions import MethodNotAllowed
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from account.models import Follow
from content.models import Story
from content.pagination import StoryCursorPagination
from content.permissions import IsStoryOwnerOrReadOnly
from content.serializers import (
    StoryCreateSerializer,
    StoryListSerializer,
    StoryRetrieveSerializer,
)


@extend_schema_view(
    list=extend_schema(
        tags=["Stories"],
        summary="List my active stories",
        responses=StoryListSerializer(many=True),
    ),
    create=extend_schema(
        tags=["Stories"],
        summary="Create story",
        request=StoryCreateSerializer,
        responses={201: StoryRetrieveSerializer},
    ),
    retrieve=extend_schema(
        tags=["Stories"],
        summary="Retrieve story",
        responses=StoryRetrieveSerializer,
    ),
    update=extend_schema(exclude=True),
    partial_update=extend_schema(exclude=True),
    destroy=extend_schema(
        tags=["Stories"],
        summary="Delete story",
        responses={204: OpenApiResponse(description="Story deleted successfully.")},
    ),
    feed=extend_schema(
        tags=["Stories"],
        summary="Story feed",
        description="List active stories from users followed by current user.",
        parameters=[
            OpenApiParameter(
                name="cursor",
                type=str,
                location=OpenApiParameter.QUERY,
                required=False,
            ),
            OpenApiParameter(
                name="page_size",
                type=int,
                location=OpenApiParameter.QUERY,
                required=False,
            ),
        ],
        responses=StoryListSerializer(many=True),
    ),
)
class StoryViewSet(ModelViewSet):
    permission_classes = [IsAuthenticated, IsStoryOwnerOrReadOnly]
    pagination_class = StoryCursorPagination
    http_method_names = ["get", "post", "delete", "head", "options"]

    def get_queryset(self):
        queryset = (
            Story.objects
            .filter(is_deleted=False)
            .select_related("user", "user__profile")
            .order_by("-created_at", "-id")
        )

        if self.action == "list":
            return queryset.filter(
                user=self.request.user,
                is_archived=False,
                created_at__gte=self._active_since(),
            )

        if self.action == "feed":
            followed_user_ids = Follow.objects.filter(
                from_user=self.request.user,
            ).values("to_user_id")

            return queryset.filter(
                user_id__in=followed_user_ids,
                is_archived=False,
                created_at__gte=self._active_since(),
            )

        if self.action in ("retrieve",):
            followed_user_ids = Follow.objects.filter(
                from_user=self.request.user,
            ).values("to_user_id")

            return queryset.filter(
                Q(user=self.request.user)
                | Q(
                    user_id__in=followed_user_ids,
                    is_archived=False,
                    created_at__gte=self._active_since(),
                )
            )

        if self.action == "destroy":
            return queryset.filter(user=self.request.user)

        return queryset

    def get_serializer_class(self):
        if self.action == "create":
            return StoryCreateSerializer

        if self.action in ("list", "feed"):
            return StoryListSerializer

        return StoryRetrieveSerializer

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    def perform_destroy(self, instance):
        instance.is_deleted = True
        instance.save(update_fields=["is_deleted"])

    @action(
        detail=False,
        methods=["get"],
        url_path="feed",
    )
    def feed(self, request):
        queryset = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(queryset)

        if page is not None:
            serializer = StoryListSerializer(
                page,
                many=True,
                context=self.get_serializer_context(),
            )
            return self.get_paginated_response(serializer.data)

        serializer = StoryListSerializer(
            queryset,
            many=True,
            context=self.get_serializer_context(),
        )

        return Response(serializer.data)

    def update(self, request, *args, **kwargs):
        raise MethodNotAllowed("PUT")

    def partial_update(self, request, *args, **kwargs):
        raise MethodNotAllowed("PATCH")

    def _active_since(self):
        return timezone.now() - timedelta(hours=24)