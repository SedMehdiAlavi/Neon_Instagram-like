from datetime import timedelta

from rest_framework import serializers

from content.models import Story


class StoryCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Story
        fields = (
            "media",
            "text",
        )

    def validate_media(self, value):
        allowed_extensions = {
            "jpg",
            "jpeg",
            "png",
            "webp",
            "gif",
            "mp4",
            "mov",
            "mkv",
            "webm",
        }

        extension = value.name.rsplit(".", 1)[-1].lower()

        if extension not in allowed_extensions:
            raise serializers.ValidationError(
                "Only image and video files are allowed."
            )

        return value


class StoryListSerializer(serializers.ModelSerializer):
    user = serializers.PrimaryKeyRelatedField(read_only=True)
    username = serializers.CharField(source="user.profile.username", read_only=True)
    user_image = serializers.ImageField(source="user.profile.image", read_only=True)
    expires_at = serializers.SerializerMethodField()
    is_expired = serializers.BooleanField(read_only=True)

    class Meta:
        model = Story
        fields = (
            "id",
            "user",
            "username",
            "user_image",
            "media",
            "text",
            "is_expired",
            "expires_at",
            "created_at",
        )

    def get_expires_at(self, obj):
        return obj.created_at + timedelta(hours=24)


class StoryRetrieveSerializer(StoryListSerializer):
    pass