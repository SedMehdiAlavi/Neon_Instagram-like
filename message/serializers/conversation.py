from django.contrib.auth import get_user_model
from rest_framework import serializers

from message.models import Conversation, DirectMessage

User = get_user_model()


class ConversationUserSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="profile.username", read_only=True)
    full_name = serializers.CharField(source="profile.full_name", read_only=True)
    image = serializers.ImageField(source="profile.image", read_only=True)

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "full_name",
            "image",
        )


class ConversationCreateSerializer(serializers.ModelSerializer):
    other_user = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.all(),
        write_only=True,
    )

    class Meta:
        model = Conversation
        fields = ("other_user",)

    def validate_other_user(self, value):
        request = self.context.get("request")

        if request and value == request.user:
            raise serializers.ValidationError(
                "You cannot create conversation with yourself."
            )

        return value

    def create(self, validated_data):
        request = self.context["request"]
        other_user = validated_data["other_user"]

        user_a, user_b = sorted(
            [request.user, other_user],
            key=lambda user: user.id,
        )

        conversation, _ = Conversation.objects.get_or_create(
            user_a=user_a,
            user_b=user_b,
            defaults={"is_deleted": False},
        )

        if conversation.is_deleted:
            conversation.is_deleted = False
            conversation.save(update_fields=["is_deleted"])

        return conversation


class LastDirectMessageSerializer(serializers.ModelSerializer):
    owner = serializers.PrimaryKeyRelatedField(read_only=True)
    owner_username = serializers.CharField(
        source="owner.profile.username",
        read_only=True,
    )

    class Meta:
        model = DirectMessage
        fields = (
            "id",
            "owner",
            "owner_username",
            "text",
            "created_at",
        )


class ConversationListSerializer(serializers.ModelSerializer):
    other_user = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()
    messages_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Conversation
        fields = (
            "id",
            "other_user",
            "last_message",
            "messages_count",
            "created_at",
            "updated_at",
        )

    def get_other_user(self, obj):
        request = self.context["request"]
        other_user = obj.user_b if obj.user_a_id == request.user.id else obj.user_a
        return ConversationUserSerializer(other_user, context=self.context).data

    def get_last_message(self, obj):
        message = (
            obj.messages
            .filter(is_deleted=False)
            .select_related("owner", "owner__profile")
            .order_by("-created_at", "-id")
            .first()
        )

        if not message:
            return None

        return LastDirectMessageSerializer(message, context=self.context).data


class ConversationRetrieveSerializer(ConversationListSerializer):
    pass