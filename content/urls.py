from django.urls import include, path
from rest_framework.routers import DefaultRouter

from content.views.comment import CommentViewSet
from content.views.post import PostViewSet

router = DefaultRouter()
router.register("posts", PostViewSet, basename="post")
router.register("comments", CommentViewSet, basename="comment")

urlpatterns = [
    path("", include(router.urls)),
]