from rest_framework import serializers

from message.models import DirectMessage


class DirectMessageCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = DirectMessage
        fields = ("text",)

    def validate_text(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError("Message text cannot be empty.")

        return value


class DirectMessageSerializer(serializers.ModelSerializer):
    owner = serializers.PrimaryKeyRelatedField(read_only=True)
    owner_username = serializers.CharField(
        source="owner.profile.username",
        read_only=True,
    )

    class Meta:
        model = DirectMessage
        fields = (
            "id",
            "conversation",
            "owner",
            "owner_username",
            "text",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields