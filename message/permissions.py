from rest_framework.permissions import BasePermission


class IsConversationParticipant(BasePermission):
    def has_object_permission(self, request, view, obj):
        return obj.user_a == request.user or obj.user_b == request.user


class IsDirectMessageParticipant(BasePermission):
    def has_object_permission(self, request, view, obj):
        return (
            obj.conversation.user_a == request.user
            or obj.conversation.user_b == request.user
        )