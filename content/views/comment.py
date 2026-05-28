from django.db.models import Count
from django.shortcuts import get_object_or_404
from rest_framework import mixins, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet

from account.utils.visibility import visible_post_owner_q, visible_related_post_owner_q
from content.models import Comment, Post
from content.permissions import IsCommentOwnerOrPostOwnerOrReadOnly
from content.serializers import (
    CommentCreateSerializer,
    CommentListSerializer,
    CommentReplySerializer,
    CommentRetrieveSerializer,
)


class PostCommentViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    GenericViewSet,
):
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "head", "options"]

    def get_post(self):
        if not hasattr(self, "_post"):
            self._post = get_object_or_404(
                Post.objects
                .filter(
                    is_deleted=False,
                    is_archived=False,
                    user__profile__is_active=True,
                )
                .filter(visible_post_owner_q(self.request.user)),
                id=self.kwargs["post_id"],
            )

        return self._post

    def get_queryset(self):
        return (
            Comment.objects
            .filter(
                post=self.get_post(),
                reply__isnull=True,
                is_deleted=False,
            )
            .select_related("user", "user__profile", "post")
            .annotate(
                replies_count_value=Count(
                    "replies",
                    distinct=True,
                )
            )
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


class CommentViewSet(
    mixins.RetrieveModelMixin,
    mixins.DestroyModelMixin,
    GenericViewSet,
):
    permission_classes = [IsAuthenticated, IsCommentOwnerOrPostOwnerOrReadOnly]
    serializer_class = CommentRetrieveSerializer
    http_method_names = ["get", "delete", "head", "options"]

    def get_queryset(self):
        return (
            Comment.objects
            .filter(
                is_deleted=False,
                post__is_deleted=False,
                post__is_archived=False,
                post__user__profile__is_active=True,
            )
            .filter(visible_related_post_owner_q(self.request.user))
            .select_related(
                "user",
                "user__profile",
                "post",
                "post__user",
                "post__user__profile",
            )
            .annotate(
                replies_count_value=Count(
                    "replies",
                    distinct=True,
                )
            )
        )

    @action(
        detail=True,
        methods=["get"],
        url_path="replies",
    )
    def replies(self, request, *args, **kwargs):
        comment = self.get_object()

        replies = (
            comment.replies
            .filter(is_deleted=False)
            .select_related("user", "user__profile")
            .order_by("created_at")
        )

        page = self.paginate_queryset(replies)

        if page is not None:
            serializer = CommentReplySerializer(
                page,
                many=True,
                context=self.get_serializer_context(),
            )
            return self.get_paginated_response(serializer.data)

        serializer = CommentReplySerializer(
            replies,
            many=True,
            context=self.get_serializer_context(),
        )

        return Response(serializer.data)

    def perform_destroy(self, instance):
        instance.is_deleted = True
        instance.save(update_fields=["is_deleted"])