from django.db import IntegrityError
from django.db.models import Count, Q
from rest_framework import mixins, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet

from account.utils.visibility import visible_post_owner_q, visible_related_post_owner_q
from content.models import Post, SavedPost
from content.serializers import (
    PostListSerializer,
    PostRetrieveSerializer,
    SavedPostCreateSerializer,
    SavedPostSerializer,
)


class SavedPostViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    mixins.RetrieveModelMixin,
    mixins.DestroyModelMixin,
    GenericViewSet,
):
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "delete", "head", "options"]
    lookup_field = "post_id"
    lookup_url_kwarg = "post_id"

    def get_queryset(self):
        return (
            SavedPost.objects
            .filter(
                user=self.request.user,
                post__is_deleted=False,
                post__is_archived=False,
                post__user__profile__is_active=True,
            )
            .filter(visible_related_post_owner_q(self.request.user))
            .select_related("user", "post", "post__user", "post__user__profile")
            .prefetch_related("post__hashtags")
            .order_by("-created_at")
        )

    def get_serializer_class(self):
        if self.action == "create":
            return SavedPostCreateSerializer

        return SavedPostSerializer

    def get_posts_queryset(self):
        return (
            Post.objects
            .filter(
                saved_by__user=self.request.user,
                is_deleted=False,
                is_archived=False,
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
            .order_by("-saved_by__created_at")
        )

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_posts_queryset())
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

    def retrieve(self, request, *args, **kwargs):
        saved_post = self.get_object()

        serializer = PostRetrieveSerializer(
            saved_post.post,
            context=self.get_serializer_context(),
        )

        return Response(serializer.data)

    def create(self, request, *args, **kwargs):
        serializer = SavedPostCreateSerializer(
            data=request.data,
            context=self.get_serializer_context(),
        )
        serializer.is_valid(raise_exception=True)

        post = serializer.validated_data["post"]

        try:
            saved_post, created = SavedPost.objects.get_or_create(
                user=request.user,
                post=post,
            )
        except IntegrityError:
            saved_post = SavedPost.objects.get(user=request.user, post=post)
            created = False

        output_serializer = SavedPostSerializer(
            saved_post,
            context=self.get_serializer_context(),
        )

        return Response(
            output_serializer.data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )

    def destroy(self, request, *args, **kwargs):
        saved_post = self.get_object()
        saved_post.delete()

        return Response(status=status.HTTP_204_NO_CONTENT)