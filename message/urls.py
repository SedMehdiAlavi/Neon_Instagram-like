from django.urls import include, path
from rest_framework.routers import DefaultRouter

from message.views import ConversationViewSet, DirectMessageViewSet

router = DefaultRouter()
router.register("conversations", ConversationViewSet, basename="conversation")
router.register(
    r"conversations/(?P<conversation_id>\d+)/messages",
    DirectMessageViewSet,
    basename="conversation-message",
)

urlpatterns = [
    path("", include(router.urls)),
]