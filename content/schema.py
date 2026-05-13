from drf_spectacular.utils import (
    OpenApiParameter,
    OpenApiResponse,
    extend_schema,
    extend_schema_view,
)

from content.serializers import (
    CommentCreateSerializer,
    CommentListSerializer,
    CommentRetrieveSerializer,
    LikeCreateSerializer,
    LikeSerializer,
    PostCreateUpdateSerializer,
    PostListSerializer,
    PostRetrieveSerializer,
    SavedPostCreateSerializer,
    SavedPostSerializer,
    StoryCreateSerializer,
    StoryListSerializer,
    StoryRetrieveSerializer,
)
from content.views.comment import CommentViewSet, PostCommentViewSet
from content.views.feed import FeedAPIView
from content.views.like import PostLikeViewSet
from content.views.post import PostViewSet
from content.views.saved_post import SavedPostViewSet
from content.views.search import HashtagPostSearchAPIView, UserSearchAPIView
from content.views.story import StoryViewSet


extend_schema_view(
    get=extend_schema(
        tags=["Feeds"],
        summary="My feed",
        description="List posts from current user and followed users.",
        parameters=[
            OpenApiParameter(
                name="ordering",
                type=str,
                location=OpenApiParameter.QUERY,
                required=False,
                description="Allowed values: latest, oldest, popular, discussed",
            ),
            OpenApiParameter(
                name="page_size",
                type=int,
                location=OpenApiParameter.QUERY,
                required=False,
            ),
            OpenApiParameter(
                name="cursor",
                type=str,
                location=OpenApiParameter.QUERY,
                required=False,
            ),
        ],
        responses=PostListSerializer(many=True),
    )
)(FeedAPIView)


extend_schema_view(
    get=extend_schema(
        tags=["Search"],
        summary="Search users by username",
        parameters=[
            OpenApiParameter(
                name="q",
                type=str,
                location=OpenApiParameter.QUERY,
                required=True,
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
    )
)(UserSearchAPIView)


extend_schema_view(
    get=extend_schema(
        tags=["Search"],
        summary="Search posts by hashtag",
        parameters=[
            OpenApiParameter(
                name="q",
                type=str,
                location=OpenApiParameter.QUERY,
                required=True,
                description="Example: django or #django",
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
)(HashtagPostSearchAPIView)


extend_schema_view(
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
)(PostViewSet)


extend_schema_view(
    create=extend_schema(
        tags=["Likes"],
        summary="Like post",
        request=LikeCreateSerializer,
        responses={201: LikeSerializer, 200: LikeSerializer},
    ),
    destroy=extend_schema(
        tags=["Likes"],
        summary="Unlike post",
        responses={
            204: OpenApiResponse(description="Post unliked successfully."),
            404: OpenApiResponse(description="Like not found."),
        },
    ),
    list=extend_schema(exclude=True),
    retrieve=extend_schema(exclude=True),
    update=extend_schema(exclude=True),
    partial_update=extend_schema(exclude=True),
)(PostLikeViewSet)


extend_schema_view(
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
    update=extend_schema(exclude=True),
    partial_update=extend_schema(exclude=True),
    destroy=extend_schema(
        tags=["Saved Posts"],
        summary="Unsave post",
        responses={
            204: OpenApiResponse(description="Post removed from saved posts."),
            404: OpenApiResponse(description="Saved post not found."),
        },
    ),
)(SavedPostViewSet)


extend_schema_view(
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
    retrieve=extend_schema(exclude=True),
    update=extend_schema(exclude=True),
    partial_update=extend_schema(exclude=True),
    destroy=extend_schema(exclude=True),
)(PostCommentViewSet)


extend_schema_view(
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
    list=extend_schema(exclude=True),
    create=extend_schema(exclude=True),
    update=extend_schema(exclude=True),
    partial_update=extend_schema(exclude=True),
)(CommentViewSet)


extend_schema_view(
    list=extend_schema(
        tags=["Stories"],
        summary="List my active stories",
        responses=StoryListSerializer(many=True),
    ),
    create=extend_schema(
        tags=["Stories"],
        summary="Create story",
        request=StoryCreateSerializer,
        responses={201: StoryRetrieveSerializer},
    ),
    retrieve=extend_schema(
        tags=["Stories"],
        summary="Retrieve story",
        responses=StoryRetrieveSerializer,
    ),
    update=extend_schema(exclude=True),
    partial_update=extend_schema(exclude=True),
    destroy=extend_schema(
        tags=["Stories"],
        summary="Delete story",
        responses={204: OpenApiResponse(description="Story deleted successfully.")},
    ),
    feed=extend_schema(
        tags=["Stories"],
        summary="Story feed",
        description="List active stories from users followed by current user.",
        parameters=[
            OpenApiParameter(
                name="cursor",
                type=str,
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
        responses=StoryListSerializer(many=True),
    ),
)(StoryViewSet)