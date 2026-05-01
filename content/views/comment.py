from django.shortcuts import get_object_or_404
from rest_framework.generics import ListCreateAPIView, RetrieveDestroyAPIView
from rest_framework.permissions import IsAuthenticated

from content.models import Comment, Post
from content.permissions import IsCommentOwnerOrPostOwnerOrReadOnly
from content.serializers import (
    CommentCreateSerializer,
    CommentListSerializer,
    CommentRetrieveSerializer,
)



class PostCommentListCreateAPIView(ListCreateAPIView):
    permission_classes = [IsAuthenticated]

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
        if self.request.method == "POST":
            return CommentCreateSerializer

        return CommentListSerializer

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["post"] = self.get_post()
        return context

    def perform_create(self, serializer):
        serializer.save(
            user=self.request.user,
            post=self.get_post(),
        )



class CommentDetailDestroyAPIView(RetrieveDestroyAPIView):
    permission_classes = [IsAuthenticated, IsCommentOwnerOrPostOwnerOrReadOnly]
    serializer_class = CommentRetrieveSerializer

    def get_queryset(self):
        return (
            Comment.objects
            .filter(post__is_deleted=False)
            .select_related("user", "user__profile", "post", "post__user")
            .prefetch_related("replies")
        )

    def perform_destroy(self, instance):
        instance.delete()