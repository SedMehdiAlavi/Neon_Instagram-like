from django.db.models import Count, Exists, OuterRef, Q
from rest_framework.exceptions import ValidationError
from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated

from account.models import Follow
from content.models import Like, Post, SavedPost
from content.pagination import FeedCursorPagination
from content.serializers import PostListSerializer


class FeedAPIView(ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = PostListSerializer
    pagination_class = FeedCursorPagination

    ordering_map = {
        "latest": ("-created_at", "-id"),
        "oldest": ("created_at", "id"),
        "popular": ("-likes_count", "-created_at", "-id"),
        "discussed": ("-comments_count", "-created_at", "-id"),
    }

    def get(self, request, *args, **kwargs):
        ordering = self.get_ordering()
        self.paginator.ordering = ordering
        return super().get(request, *args, **kwargs)

    def get_queryset(self):
        user = self.request.user
        ordering = self.get_ordering()

        followed_user_ids = Follow.objects.filter(
            from_user=user,
            to_user__profile__is_active=True,
        ).values("to_user_id")

        return (
            Post.objects
            .filter(
                Q(user=user) | Q(user_id__in=followed_user_ids),
                is_deleted=False,
                is_archived=False,
                user__profile__is_active=True,
            )
            .select_related("user", "user__profile")
            .prefetch_related("hashtags")
            .annotate(
                likes_count=Count("likes", distinct=True),
                comments_count=Count(
                    "comments",
                    filter=Q(comments__is_deleted=False),
                    distinct=True,
                ),
                is_liked_by_me=Exists(
                    Like.objects.filter(
                        user=user,
                        post=OuterRef("pk"),
                    )
                ),
                is_saved_by_me=Exists(
                    SavedPost.objects.filter(
                        user=user,
                        post=OuterRef("pk"),
                    )
                ),
            )
            .order_by(*ordering)
        )

    def get_ordering(self):
        ordering_key = self.request.query_params.get("ordering", "latest")

        try:
            return self.ordering_map[ordering_key]
        except KeyError as exc:
            raise ValidationError(
                {
                    "ordering": (
                        "Invalid ordering. Allowed values are: "
                        "latest, oldest, popular, discussed."
                    )
                }
            ) from exc