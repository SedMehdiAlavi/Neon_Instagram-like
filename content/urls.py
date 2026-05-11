from django.urls import include, path
from rest_framework.routers import DefaultRouter

from content.views.comment import CommentViewSet, PostCommentViewSet
from content.views.feed import FeedAPIView
from content.views.like import PostLikeViewSet
from content.views.post import PostViewSet
from content.views.saved_post import SavedPostViewSet

router = DefaultRouter()

router.register("posts", PostViewSet, basename="post")
router.register("likes", PostLikeViewSet, basename="like")
router.register("saved-posts", SavedPostViewSet, basename="saved-post")
router.register(
    r"posts/(?P<post_id>\d+)/comments",
    PostCommentViewSet,
    basename="post-comment",
)
router.register("comments", CommentViewSet, basename="comment")

urlpatterns = [
    path("feed/", FeedAPIView.as_view(), name="feed"),
    path("", include(router.urls)),
]