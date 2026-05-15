from django.db.models import Count, Max, Q
from rest_framework import mixins, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet

from message.models import Conversation
from message.pagination import InboxPagination
from message.permissions import IsConversationParticipant
from message.serializers import (
    ConversationCreateSerializer,
    ConversationListSerializer,
    ConversationRetrieveSerializer,
)


class ConversationViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    mixins.RetrieveModelMixin,
    mixins.DestroyModelMixin,
    GenericViewSet,
):
    permission_classes = [IsAuthenticated, IsConversationParticipant]
    pagination_class = InboxPagination
    http_method_names = ["get", "post", "delete", "head", "options"]

    def get_queryset(self):
        return (
            Conversation.objects
            .filter(
                Q(user_a=self.request.user) | Q(user_b=self.request.user),
                is_deleted=False,
            )
            .select_related(
                "user_a",
                "user_a__profile",
                "user_b",
                "user_b__profile",
            )
            .annotate(
                last_message_at=Max(
                    "messages__created_at",
                    filter=Q(messages__is_deleted=False),
                ),
                messages_count=Count(
                    "messages",
                    filter=Q(messages__is_deleted=False),
                    distinct=True,
                ),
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

        other_user = serializer.validated_data["other_user"]

        user_a, user_b = sorted(
            [request.user, other_user],
            key=lambda user: user.id,
        )

        conversation, created = Conversation.objects.get_or_create(
            user_a=user_a,
            user_b=user_b,
            defaults={"is_deleted": False},
        )

        if conversation.is_deleted:
            conversation.is_deleted = False
            conversation.save(update_fields=["is_deleted"])
            created = True

        output_serializer = ConversationRetrieveSerializer(
            conversation,
            context=self.get_serializer_context(),
        )

        return Response(
            output_serializer.data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )

    def perform_destroy(self, instance):
        instance.is_deleted = True
        instance.save(update_fields=["is_deleted"])