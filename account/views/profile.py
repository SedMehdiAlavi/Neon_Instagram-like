from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.exceptions import MethodNotAllowed
from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ModelViewSet

from account.models import Profile
from account.permissions import IsProfileOwnerOrReadOnly
from account.serializers import (
    ProfileListSerializer,
    ProfileRetrieveSerializer,
    ProfileUpdateSerializer,
)


@extend_schema_view(
    list=extend_schema(
        tags=["Profiles"],
        summary="List profiles",
        responses=ProfileListSerializer(many=True),
    ),
    retrieve=extend_schema(
        tags=["Profiles"],
        summary="Retrieve profile",
        responses=ProfileRetrieveSerializer,
    ),
    update=extend_schema(
        tags=["Profiles"],
        summary="Update profile",
        request=ProfileUpdateSerializer,
        responses=ProfileRetrieveSerializer,
    ),
    partial_update=extend_schema(
        tags=["Profiles"],
        summary="Partially update profile",
        request=ProfileUpdateSerializer,
        responses=ProfileRetrieveSerializer,
    ),
)
class ProfileViewSet(ModelViewSet):
    permission_classes = [IsAuthenticated, IsProfileOwnerOrReadOnly]
    http_method_names = ["get", "put", "patch", "head", "options"]

    def get_queryset(self):
        return (
            Profile.objects
            .filter(is_active=True)
            .select_related("user")
            .order_by("-created_at")
        )

    def get_serializer_class(self):
        if self.action == "list":
            return ProfileListSerializer

        if self.action in ("update", "partial_update"):
            return ProfileUpdateSerializer

        return ProfileRetrieveSerializer

    def create(self, request, *args, **kwargs):
        raise MethodNotAllowed("POST")

    def destroy(self, request, *args, **kwargs):
        raise MethodNotAllowed("DELETE")