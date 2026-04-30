from django.conf import settings
from rest_framework import status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.generics import ListAPIView, RetrieveUpdateAPIView
from rest_framework import serializers
from rest_framework.permissions import IsAuthenticated
from account.models import Profile
from account.permissions import IsProfileOwnerOrReadOnly


from account.serializers import (
    ProfileUpdateSerializer,
    ProfileListSerializer,
    ProfileRetrieveSerializer,
)




class ProfileListAPIView(ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = ProfileListSerializer

    def get_queryset(self):
        return (
            Profile.objects
            .filter(is_active=True)
            .select_related("user")
            .order_by("-created_at")
        )

    
    
class ProfileDetailAPIView(RetrieveUpdateAPIView):
    permission_classes = [IsAuthenticated, IsProfileOwnerOrReadOnly]

    def get_queryset(self):
        return (
            Profile.objects
            .filter(is_active=True)
            .select_related("user")
        )

    def get_serializer_class(self):
        if self.request.method in ("PUT", "PATCH"):
            return ProfileUpdateSerializer

        return ProfileRetrieveSerializer
