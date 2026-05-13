from django.db.models import Count, Max, Q
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from message.models import Conversation
from message.pagination import InboxPagination
from message.permissions import IsConversationParticipant
from message.serializers import (
    ConversationCreateSerializer,
    ConversationListSerializer,
    ConversationRetrieveSerializer,
)



class ConversationViewSet(ModelViewSet):
    permission_classes = [IsAuthenticated, IsConversationParticipant]
    pagination_class = InboxPagination
    http_method_names = ["get", "post", "delete", "head", "options"]

    def get_queryset(self):
        return (
            Conversation.objects
            .filter(Q(user_a=self.request.user) | Q(user_b=self.request.user))
            .select_related(
                "user_a",
                "user_a__profile",
                "user_b",
                "user_b__profile",
            )
            .annotate(
                last_message_at=Max("messages__created_at"),
                messages_count=Count("messages", distinct=True),
            )
            .order_by("-last_message_at", "-updated_at", "-id")
        )

    def get_serializer_class(self):
        if self.action == "create":
            return ConversationCreateSerializer

        if self.action == "list":
            return ConversationListSerializer

        return ConversationRetrieveSerializer

    def create(self, request, *args, **kwargs):
        serializer = ConversationCreateSerializer(
            data=request.data,
            context=self.get_serializer_context(),
        )
        serializer.is_valid(raise_exception=True)

        conversation = serializer.save()

        existed = Conversation.objects.filter(id=conversation.id).exists()
        output_serializer = ConversationRetrieveSerializer(
            conversation,
            context=self.get_serializer_context(),
        )

        return Response(
            output_serializer.data,
            status=status.HTTP_200_OK if existed else status.HTTP_201_CREATED,
        )