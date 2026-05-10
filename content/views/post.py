from django.db import IntegrityError
from django.db.models import Count
from drf_spectacular.utils import OpenApiResponse, extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from content.models import Like, Post
from content.permissions import IsPostOwnerOrReadOnly
from content.serializers import (
    CommentCreateSerializer,
    CommentListSerializer,
    LikeSerializer,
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
    like=extend_schema(
        tags=["Posts"],
        summary="Like post",
        responses={201: LikeSerializer, 200: LikeSerializer},
    ),
    unlike=extend_schema(
        tags=["Posts"],
        summary="Unlike post",
        responses={
            204: OpenApiResponse(description="Post unliked successfully."),
            404: OpenApiResponse(description="Like not found."),
        },
    ),
    comments=extend_schema(
        tags=["Posts"],
        summary="List or create post comments",
        request=CommentCreateSerializer,
        responses={
            200: CommentListSerializer(many=True),
            201: CommentCreateSerializer,
        },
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

        if self.action in ("list", "like", "unlike", "comments"):
            queryset = queryset.filter(is_archived=False)

        return queryset

    def get_serializer_class(self):
        if self.action == "list":
            return PostListSerializer

        if self.action in ("create", "update", "partial_update"):
            return PostCreateUpdateSerializer

        return PostRetrieveSerializer

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    def perform_destroy(self, instance):
        instance.is_deleted = True
        instance.save(update_fields=["is_deleted"])

    @action(detail=True, methods=["post"], url_path="like")
    def like(self, request, pk=None):
        post = self.get_object()

        try:
            like, created = Like.objects.get_or_create(
                user=request.user,
                post=post,
            )
        except IntegrityError:
            like = Like.objects.get(user=request.user, post=post)
            created = False

        serializer = LikeSerializer(like)

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )

    @action(detail=True, methods=["delete"], url_path="unlike")
    def unlike(self, request, pk=None):
        post = self.get_object()

        like = Like.objects.filter(
            user=request.user,
            post=post,
        ).first()

        if not like:
            return Response(
                {"detail": "Like not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        like.delete()

        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["get", "post"], url_path="comments")
    def comments(self, request, pk=None):
        post = self.get_object()

        if request.method == "POST":
            serializer = CommentCreateSerializer(
                data=request.data,
                context={
                    **self.get_serializer_context(),
                    "post": post,
                },
            )
            serializer.is_valid(raise_exception=True)
            serializer.save(user=request.user, post=post)

            return Response(
                serializer.data,
                status=status.HTTP_201_CREATED,
            )

        comments = (
            post.comments
            .filter(reply__isnull=True)
            .select_related("user", "user__profile", "post")
            .prefetch_related("replies")
            .order_by("-created_at")
        )

        page = self.paginate_queryset(comments)

        if page is not None:
            serializer = CommentListSerializer(
                page,
                many=True,
                context=self.get_serializer_context(),
            )
            return self.get_paginated_response(serializer.data)

        serializer = CommentListSerializer(
            comments,
            many=True,
            context=self.get_serializer_context(),
        )

        return Response(serializer.data)