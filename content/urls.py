from django.urls import include, path
from rest_framework.routers import DefaultRouter

from content.views.comment import CommentViewSet, PostCommentViewSet
from content.views.feed import FeedAPIView
from content.views.like import PostLikeViewSet
from content.views.post import PostViewSet
from content.views.saved_post import SavedPostViewSet
from content.views.search import HashtagPostSearchAPIView, UserSearchAPIView
from content.views.story import StoryViewSet

router = DefaultRouter()

router.register("posts", PostViewSet, basename="post")
router.register("likes", PostLikeViewSet, basename="like")
router.register("saved-posts", SavedPostViewSet, basename="saved-post")
router.register("stories", StoryViewSet, basename="story")
router.register(
    r"posts/(?P<post_id>\d+)/comments",
    PostCommentViewSet,
    basename="post-comment",
)
router.register("comments", CommentViewSet, basename="comment")

urlpatterns = [
    path("feed/", FeedAPIView.as_view(), name="feed"),
    path("search/users/", UserSearchAPIView.as_view(), name="search-users"),
    path("search/posts/", HashtagPostSearchAPIView.as_view(), name="search-posts"),
    path("", include(router.urls)),
]