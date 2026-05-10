from rest_framework import serializers

from content.models import Like, Post


class LikeCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Like
        fields = ("post",)

    def validate_post(self, value: Post) -> Post:
        if value.is_deleted or value.is_archived:
            raise serializers.ValidationError("Post is not available.")

        return value


class LikeSerializer(serializers.ModelSerializer):
    user = serializers.PrimaryKeyRelatedField(read_only=True)
    post = serializers.PrimaryKeyRelatedField(read_only=True)
    username = serializers.CharField(source="user.profile.username", read_only=True)

    class Meta:
        model = Like
        fields = (
            "id",
            "user",
            "username",
            "post",
            "created_at",
        )
        read_only_fields = fields