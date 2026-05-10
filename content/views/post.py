from django.db.models import Count, Q
from drf_spectacular.utils import (
    OpenApiParameter,
    OpenApiResponse,
    extend_schema,
    extend_schema_view,
)
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from content.models import Post
from content.permissions import IsPostOwnerOrReadOnly
from content.serializers import (
    PostCreateUpdateSerializer,
    PostListSerializer,
    PostRetrieveSerializer,
)


@extend_schema_view(
    list=extend_schema(
        tags=["Posts"],
        summary="List posts",
        responses=PostListSerializer(many=True),
    ),
    create=extend_schema(
        tags=["Posts"],
        summary="Create post",
        request=PostCreateUpdateSerializer,
        responses={201: PostRetrieveSerializer},
    ),
    retrieve=extend_schema(
        tags=["Posts"],
        summary="Retrieve post",
        responses=PostRetrieveSerializer,
    ),
    update=extend_schema(
        tags=["Posts"],
        summary="Update post",
        request=PostCreateUpdateSerializer,
        responses=PostRetrieveSerializer,
    ),
    partial_update=extend_schema(
        tags=["Posts"],
        summary="Partially update post",
        request=PostCreateUpdateSerializer,
        responses=PostRetrieveSerializer,
    ),
    destroy=extend_schema(
        tags=["Posts"],
        summary="Soft delete post",
        responses={204: OpenApiResponse(description="Post deleted successfully.")},
    ),
    user_posts=extend_schema(
        tags=["Posts"],
        summary="List posts by user",
        parameters=[
            OpenApiParameter(
                name="user_id",
                type=int,
                location=OpenApiParameter.PATH,
                required=True,
            ),
        ],
        responses=PostListSerializer(many=True),
    ),
)
class PostViewSet(ModelViewSet):
    permission_classes = [IsAuthenticated, IsPostOwnerOrReadOnly]

    def get_queryset(self):
        queryset = (
            Post.objects
            .filter(is_deleted=False)
            .select_related("user", "user__profile")
            .prefetch_related("hashtags")
            .annotate(
                likes_count=Count("likes", distinct=True),
                comments_count=Count("comments", distinct=True),
            )
            .order_by("-created_at")
        )

        if self.action in ("list", "user_posts"):
            queryset = queryset.filter(is_archived=False)

        if self.action == "retrieve":
            queryset = queryset.filter(
                Q(is_archived=False) | Q(user=self.request.user)
            )

        return queryset

    def get_serializer_class(self):
        if self.action in ("list", "user_posts"):
            return PostListSerializer

        if self.action in ("create", "update", "partial_update"):
            return PostCreateUpdateSerializer

        return PostRetrieveSerializer

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    def perform_destroy(self, instance):
        instance.is_deleted = True
        instance.save(update_fields=["is_deleted"])

    @extend_schema(
        tags=["Posts"],
        summary="List posts by user",
        responses=PostListSerializer(many=True),
    )
    def user_posts(self, request, user_id=None):
        queryset = self.filter_queryset(
            self.get_queryset().filter(user_id=user_id)
        )

        page = self.paginate_queryset(queryset)

        if page is not None:
            serializer = PostListSerializer(
                page,
                many=True,
                context=self.get_serializer_context(),
            )
            return self.get_paginated_response(serializer.data)

        serializer = PostListSerializer(
            queryset,
            many=True,
            context=self.get_serializer_context(),
        )
        return Response(serializer.data)