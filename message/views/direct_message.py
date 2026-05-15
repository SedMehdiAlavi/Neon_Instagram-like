from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import mixins, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet

from message.models import Conversation, DirectMessage
from message.pagination import DirectMessageCursorPagination
from message.permissions import IsDirectMessageParticipant
from message.serializers import (
    DirectMessageCreateSerializer,
    DirectMessageSerializer,
)


class DirectMessageViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    mixins.RetrieveModelMixin,
    mixins.DestroyModelMixin,
    GenericViewSet,
):
    permission_classes = [IsAuthenticated, IsDirectMessageParticipant]
    pagination_class = DirectMessageCursorPagination
    http_method_names = ["get", "post", "delete", "head", "options"]

    def get_conversation(self):
        if not hasattr(self, "_conversation"):
            self._conversation = get_object_or_404(
                Conversation.objects.filter(
                    Q(user_a=self.request.user) | Q(user_b=self.request.user),
                    is_deleted=False,
                ),
                id=self.kwargs["conversation_id"],
            )

        return self._conversation

    def get_queryset(self):
        return (
            DirectMessage.objects
            .filter(
                conversation=self.get_conversation(),
                is_deleted=False,
            )
            .select_related("owner", "owner__profile", "conversation")
            .order_by("created_at", "id")
        )

    def get_serializer_class(self):
        if self.action == "create":
            return DirectMessageCreateSerializer

        return DirectMessageSerializer

    def create(self, request, *args, **kwargs):
        serializer = DirectMessageCreateSerializer(
            data=request.data,
            context=self.get_serializer_context(),
        )
        serializer.is_valid(raise_exception=True)

        message = serializer.save(
            conversation=self.get_conversation(),
            owner=request.user,
        )

        output_serializer = DirectMessageSerializer(
            message,
            context=self.get_serializer_context(),
        )

        return Response(
            output_serializer.data,
            status=status.HTTP_201_CREATED,
        )

    def perform_destroy(self, instance):
        instance.is_deleted = True
        instance.save(update_fields=["is_deleted"])