from django.db import IntegrityError
from rest_framework import mixins, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet

from account.utils.visibility import visible_related_post_owner_q
from content.models import Like
from content.serializers import LikeCreateSerializer, LikeSerializer


class PostLikeViewSet(
    mixins.CreateModelMixin,
    mixins.DestroyModelMixin,
    GenericViewSet,
):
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
                post__user__profile__is_active=True,
            )
            .filter(visible_related_post_owner_q(self.request.user))
            .select_related("user", "user__profile", "post")
        )

    def get_serializer_class(self):
        if self.action == "create":
            return LikeCreateSerializer

        return LikeSerializer

    def create(self, request, *args, **kwargs):
        serializer = LikeCreateSerializer(
            data=request.data,
            context=self.get_serializer_context(),
        )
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

        output_serializer = LikeSerializer(
            like,
            context=self.get_serializer_context(),
        )

        return Response(
            output_serializer.data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )

    def destroy(self, request, *args, **kwargs):
        like = self.get_object()
        like.delete()

        return Response(status=status.HTTP_204_NO_CONTENT)