from django.db.models import Count, Exists, OuterRef
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.exceptions import ValidationError
from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated

from account.models import Profile
from account.serializers import ProfileListSerializer
from content.models import Like, Post, SavedPost
from content.pagination import SearchPageNumberPagination
from content.serializers import PostListSerializer


class UserSearchAPIView(ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = ProfileListSerializer
    pagination_class = SearchPageNumberPagination

    @extend_schema(
        tags=["Search"],
        summary="Search users by username",
        parameters=[
            OpenApiParameter(
                name="q",
                type=str,
                location=OpenApiParameter.QUERY,
                required=True,
                description="Username search query.",
            ),
            OpenApiParameter(
                name="page",
                type=int,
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
        responses=ProfileListSerializer(many=True),
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    def get_queryset(self):
        query = self._get_query_param()

        return (
            Profile.objects
            .filter(
                is_active=True,
                username__icontains=query,
            )
            .select_related("user")
            .order_by("username")
        )

    def _get_query_param(self) -> str:
        query = self.request.query_params.get("q", "").strip().lower()

        if not query:
            raise ValidationError({"q": "Search query is required."})

        return query


class HashtagPostSearchAPIView(ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = PostListSerializer
    pagination_class = SearchPageNumberPagination

    @extend_schema(
        tags=["Search"],
        summary="Search posts by hashtag",
        parameters=[
            OpenApiParameter(
                name="q",
                type=str,
                location=OpenApiParameter.QUERY,
                required=True,
                description="Hashtag search query. Example: django or #django",
            ),
            OpenApiParameter(
                name="page",
                type=int,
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
        responses=PostListSerializer(many=True),
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    def get_queryset(self):
        query = self._get_query_param()
        user = self.request.user

        return (
            Post.objects
            .filter(
                is_deleted=False,
                is_archived=False,
                hashtags__name__icontains=query,
            )
            .select_related("user", "user__profile")
            .prefetch_related("hashtags")
            .annotate(
                likes_count=Count("likes", distinct=True),
                comments_count=Count("comments", distinct=True),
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
            .distinct()
            .order_by("-created_at", "-id")
        )

    def _get_query_param(self) -> str:
        query = self.request.query_params.get("q", "").strip().lower().lstrip("#")

        if not query:
            raise ValidationError({"q": "Hashtag search query is required."})

        return query