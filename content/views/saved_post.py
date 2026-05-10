from django.db import IntegrityError
from django.db.models import Count
from drf_spectacular.utils import OpenApiResponse, extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from content.models import Post, SavedPost
from content.serializers import (
    PostListSerializer,
    PostRetrieveSerializer,
    SavedPostCreateSerializer,
    SavedPostSerializer,
)


@extend_schema_view(
    list=extend_schema(
        tags=["Saved Posts"],
        summary="List my saved posts",
        responses=PostListSerializer(many=True),
    ),
    create=extend_schema(
        tags=["Saved Posts"],
        summary="Save post",
        request=SavedPostCreateSerializer,
        responses={201: SavedPostSerializer, 200: SavedPostSerializer},
    ),
    retrieve=extend_schema(
        tags=["Saved Posts"],
        summary="Retrieve saved post detail",
        responses=PostRetrieveSerializer,
    ),
    destroy=extend_schema(
        tags=["Saved Posts"],
        summary="Unsave post",
        responses={
            204: OpenApiResponse(description="Post removed from saved posts."),
            404: OpenApiResponse(description="Saved post not found."),
        },
    ),
)
class SavedPostViewSet(ModelViewSet):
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
            )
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
            )
            .select_related("user", "user__profile")
            .prefetch_related("hashtags")
            .annotate(
                likes_count=Count("likes", distinct=True),
                comments_count=Count("comments", distinct=True),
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
        serializer = SavedPostCreateSerializer(data=request.data)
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

        output_serializer = SavedPostSerializer(saved_post)

        return Response(
            output_serializer.data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )

    def destroy(self, request, *args, **kwargs):
        saved_post = self.get_object()
        saved_post.delete()

        return Response(status=status.HTTP_204_NO_CONTENT)