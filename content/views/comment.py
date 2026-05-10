# content/views/comment.py

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiResponse, extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.exceptions import MethodNotAllowed
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from content.models import Comment, Post
from content.permissions import IsCommentOwnerOrPostOwnerOrReadOnly
from content.serializers import (
    CommentCreateSerializer,
    CommentListSerializer,
    CommentRetrieveSerializer,
)


@extend_schema_view(
    list=extend_schema(
        tags=["Post Comments"],
        summary="List post comments",
        responses=CommentListSerializer(many=True),
    ),
    create=extend_schema(
        tags=["Post Comments"],
        summary="Create comment or reply",
        request=CommentCreateSerializer,
        responses={201: CommentRetrieveSerializer},
    ),
)
class PostCommentViewSet(ModelViewSet):
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "head", "options"]

    def get_post(self):
        if not hasattr(self, "_post"):
            self._post = get_object_or_404(
                Post,
                id=self.kwargs["post_id"],
                is_deleted=False,
                is_archived=False,
            )

        return self._post

    def get_queryset(self):
        return (
            Comment.objects
            .filter(
                post=self.get_post(),
                reply__isnull=True,
            )
            .select_related("user", "user__profile", "post")
            .prefetch_related("replies")
            .order_by("-created_at")
        )

    def get_serializer_class(self):
        if self.action == "create":
            return CommentCreateSerializer

        return CommentListSerializer

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["post"] = self.get_post()
        return context

    def create(self, request, *args, **kwargs):
        serializer = CommentCreateSerializer(
            data=request.data,
            context=self.get_serializer_context(),
        )
        serializer.is_valid(raise_exception=True)

        comment = serializer.save(
            user=request.user,
            post=self.get_post(),
        )

        output_serializer = CommentRetrieveSerializer(
            comment,
            context=self.get_serializer_context(),
        )

        return Response(
            output_serializer.data,
            status=status.HTTP_201_CREATED,
        )

    @extend_schema(exclude=True)
    def retrieve(self, request, *args, **kwargs):
        raise MethodNotAllowed("GET")

    @extend_schema(exclude=True)
    def update(self, request, *args, **kwargs):
        raise MethodNotAllowed("PUT")

    @extend_schema(exclude=True)
    def partial_update(self, request, *args, **kwargs):
        raise MethodNotAllowed("PATCH")

    @extend_schema(exclude=True)
    def destroy(self, request, *args, **kwargs):
        raise MethodNotAllowed("DELETE")


@extend_schema_view(
    retrieve=extend_schema(
        tags=["Comments"],
        summary="Retrieve comment",
        responses=CommentRetrieveSerializer,
    ),
    destroy=extend_schema(
        tags=["Comments"],
        summary="Delete comment",
        responses={204: OpenApiResponse(description="Comment deleted successfully.")},
    ),
)
class CommentViewSet(ModelViewSet):
    permission_classes = [IsAuthenticated, IsCommentOwnerOrPostOwnerOrReadOnly]
    serializer_class = CommentRetrieveSerializer
    http_method_names = ["get", "delete", "head", "options"]

    def get_queryset(self):
        return (
            Comment.objects
            .filter(post__is_deleted=False)
            .select_related("user", "user__profile", "post", "post__user")
            .prefetch_related("replies")
        )

    @extend_schema(exclude=True)
    def list(self, request, *args, **kwargs):
        raise MethodNotAllowed("GET")

    @extend_schema(exclude=True)
    def create(self, request, *args, **kwargs):
        raise MethodNotAllowed("POST")

    @extend_schema(exclude=True)
    def update(self, request, *args, **kwargs):
        raise MethodNotAllowed("PUT")

    @extend_schema(exclude=True)
    def partial_update(self, request, *args, **kwargs):
        raise MethodNotAllowed("PATCH")

    def perform_destroy(self, instance):
        instance.delete()