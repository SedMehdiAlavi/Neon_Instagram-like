from rest_framework import mixins
from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import GenericViewSet

from account.models import Profile
from account.permissions import IsProfileOwnerOrReadOnly
from account.serializers import (
    ProfileListSerializer,
    ProfileRetrieveSerializer,
    ProfileUpdateSerializer,
)
from account.utils.visibility import visible_profile_q


class ProfileViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    GenericViewSet,
):
    permission_classes = [IsAuthenticated, IsProfileOwnerOrReadOnly]
    http_method_names = ["get", "put", "patch", "head", "options"]

    def get_queryset(self):
        return (
            Profile.objects
            .filter(is_active=True)
            .filter(visible_profile_q(self.request.user))
            .select_related("user")
            .order_by("-created_at")
        )

    def get_serializer_class(self):
        if self.action == "list":
            return ProfileListSerializer

        if self.action in ("update", "partial_update"):
            return ProfileUpdateSerializer

        return ProfileRetrieveSerializer