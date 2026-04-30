from django.urls import path

from .views import (PostDetailAPIView, PostListCreateAPIView,
                    PostLikeAPIView, PostUnlikeAPIView
                    )

urlpatterns = [
    path("posts/", PostListCreateAPIView.as_view(), name="post-list-create"),
    path("posts/<int:pk>/", PostDetailAPIView.as_view(), name="post-detail"),
    path("posts/<int:post_id>/like/", PostLikeAPIView.as_view(), name="post-like"),
    path("posts/<int:post_id>/unlike/", PostUnlikeAPIView.as_view(), name="post-unlike"),

]