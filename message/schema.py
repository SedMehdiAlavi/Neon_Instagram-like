from drf_spectacular.utils import (
    OpenApiParameter,
    OpenApiResponse,
    extend_schema,
    extend_schema_view,
)

from message.serializers import (
    ConversationCreateSerializer,
    ConversationListSerializer,
    ConversationRetrieveSerializer,
    DirectMessageCreateSerializer,
    DirectMessageSerializer,
)
from message.views import ConversationViewSet, DirectMessageViewSet


extend_schema_view(
    list=extend_schema(
        tags=["Direct Messages"],
        summary="Inbox",
        description="List current user's conversations ordered by latest message.",
        responses=ConversationListSerializer(many=True),
    ),
    create=extend_schema(
        tags=["Direct Messages"],
        summary="Create or get conversation",
        request=ConversationCreateSerializer,
        responses={
            201: ConversationRetrieveSerializer,
            200: ConversationRetrieveSerializer,
        },
    ),
    retrieve=extend_schema(
        tags=["Direct Messages"],
        summary="Retrieve conversation",
        responses=ConversationRetrieveSerializer,
    ),
    update=extend_schema(exclude=True),
    partial_update=extend_schema(exclude=True),
    destroy=extend_schema(
        tags=["Direct Messages"],
        summary="Delete conversation",
        responses={204: OpenApiResponse(description="Conversation deleted.")},
    ),
)(ConversationViewSet)


extend_schema_view(
    list=extend_schema(
        tags=["Direct Messages"],
        summary="List conversation messages",
        description="List messages of a conversation in chronological order.",
        parameters=[
            OpenApiParameter(
                name="conversation_id",
                type=int,
                location=OpenApiParameter.PATH,
                required=True,
            ),
            OpenApiParameter(
                name="cursor",
                type=str,
                location=OpenApiParameter.QUERY,
                required=False,
            ),
            OpenApiParameter(
                name="page_size",
                type=int,
                location=OpenApiParameter.QUERY,
                required=False,
            ),
        ],
        responses=DirectMessageSerializer(many=True),
    ),
    create=extend_schema(
        tags=["Direct Messages"],
        summary="Send text message",
        request=DirectMessageCreateSerializer,
        responses={201: DirectMessageSerializer},
    ),
    retrieve=extend_schema(
        tags=["Direct Messages"],
        summary="Retrieve message",
        responses=DirectMessageSerializer,
    ),
    update=extend_schema(exclude=True),
    partial_update=extend_schema(exclude=True),
    destroy=extend_schema(exclude=True),
)(DirectMessageViewSet)