from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.exceptions import MethodNotAllowed
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from message.models import Conversation, DirectMessage
from message.pagination import DirectMessageCursorPagination
from message.permissions import IsDirectMessageParticipant
from message.serializers import (
    DirectMessageCreateSerializer,
    DirectMessageSerializer,
)



class DirectMessageViewSet(ModelViewSet):
    permission_classes = [IsAuthenticated, IsDirectMessageParticipant]
    pagination_class = DirectMessageCursorPagination
    http_method_names = ["get", "post", "head", "options"]

    def get_conversation(self):
        if not hasattr(self, "_conversation"):
            self._conversation = get_object_or_404(
                Conversation.objects.filter(
                    Q_user_participant(self.request.user),
                ),
                id=self.kwargs["conversation_id"],
            )

        return self._conversation

    def get_queryset(self):
        return (
            DirectMessage.objects
            .filter(conversation=self.get_conversation())
            .select_related("owner", "owner__profile", "conversation")
            .order_by("created_at", "id")
        )

    def get_serializer_class(self):
        if self.action == "create":
            return DirectMessageCreateSerializer

        return DirectMessageSerializer

    def create(self, request, *args, **kwargs):
        serializer = DirectMessageCreateSerializer(data=request.data)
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

    def update(self, request, *args, **kwargs):
        raise MethodNotAllowed("PUT")

    def partial_update(self, request, *args, **kwargs):
        raise MethodNotAllowed("PATCH")

    def destroy(self, request, *args, **kwargs):
        raise MethodNotAllowed("DELETE")


def Q_user_participant(user):
    from django.db.models import Q

    return Q(user_a=user) | Q(user_b=user)