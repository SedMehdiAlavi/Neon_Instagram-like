from django.db.models import Count, Q
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from account.utils.visibility import visible_post_owner_q
from content.models import Post
from content.permissions import IsPostOwnerOrReadOnly
from content.serializers import (
    PostCreateUpdateSerializer,
    PostListSerializer,
    PostRetrieveSerializer,
)


class PostViewSet(ModelViewSet):
    permission_classes = [IsAuthenticated, IsPostOwnerOrReadOnly]

    def get_queryset(self):
        queryset = (
            Post.objects
            .filter(
                is_deleted=False,
                user__profile__is_active=True,
            )
            .filter(visible_post_owner_q(self.request.user))
            .select_related("user", "user__profile")
            .prefetch_related("hashtags")
            .annotate(
                likes_count=Count("likes", distinct=True),
                comments_count=Count(
                    "comments",
                    filter=Q(comments__is_deleted=False),
                    distinct=True,
                ),
            )
            .order_by("-created_at", "-id")
        )

        if self.action in ("list", "user_posts"):
            queryset = queryset.filter(is_archived=False)

        if self.action == "retrieve":
            queryset = queryset.filter(
                Q(is_archived=False) | Q(user=self.request.user)
            )

        if self.action == "destroy":
            queryset = queryset.filter(user=self.request.user)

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

    @action(
        detail=False,
        methods=["get"],
        url_path=r"user/(?P<user_id>\d+)",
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