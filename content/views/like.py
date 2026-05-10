from django.db import IntegrityError
from drf_spectacular.utils import OpenApiResponse, extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from content.models import Like
from content.serializers import LikeCreateSerializer, LikeSerializer


@extend_schema_view(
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
)
class PostLikeViewSet(ModelViewSet):
    permission_classes = [IsAuthenticated]
    http_method_names = ["post", "delete", "head", "options"]
    lookup_field = "post_id"
    lookup_url_kwarg = "post_id"

    def get_queryset(self):
        return (
            Like.objects
            .filter(
                user=self.request.user,
                post__is_deleted=False,
                post__is_archived=False,
            )
            .select_related("user", "user__profile", "post")
        )

    def get_serializer_class(self):
        if self.action == "create":
            return LikeCreateSerializer

        return LikeSerializer

    def create(self, request, *args, **kwargs):
        serializer = LikeCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        post = serializer.validated_data["post"]

        try:
            like, created = Like.objects.get_or_create(
                user=request.user,
                post=post,
            )
        except IntegrityError:
            like = Like.objects.get(user=request.user, post=post)
            created = False

        output_serializer = LikeSerializer(like)

        return Response(
            output_serializer.data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )

    def destroy(self, request, *args, **kwargs):
        like = self.get_object()
        like.delete()

        return Response(status=status.HTTP_204_NO_CONTENT)