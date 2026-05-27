from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularRedocView,
    SpectacularSwaggerView,
)

from core.views import (
    CreatePostPageView,
    CreateStoryPageView,
    ExplorePageView,
    HomePageView,
    LoginPageView,
    MessagesPageView,
    ProfilePageView,
    PublicProfilePageView,
    ProfileSetupPageView,
)


urlpatterns = [
    path("", LoginPageView.as_view(), name="login-page"),
    path("setup-profile/", ProfileSetupPageView.as_view(), name="profile-setup-page"),
    path("home/", HomePageView.as_view(), name="home-page"),
    path("profile/", ProfilePageView.as_view(), name="profile-page"),
    path("users/<int:user_id>/", PublicProfilePageView.as_view(), name="public-profile-page"),
    path("explore/", ExplorePageView.as_view(), name="explore-page"),
    path("create/", CreatePostPageView.as_view(), name="create-post-page"),
    path("create-story/", CreateStoryPageView.as_view(), name="create-story-page"),
    path("direct/", MessagesPageView.as_view(), name="messages-page"),
    path("admin/", admin.site.urls),
    path("account/", include("account.urls")),
    path("content/", include("content.urls")),
    path("messages/", include("message.urls")),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)