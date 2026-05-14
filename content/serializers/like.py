from rest_framework import serializers

from account.models import Follow
from content.models import Like, Post


class LikeCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Like
        fields = ("post",)

    def validate_post(self, value: Post) -> Post:
        request = self.context.get("request")

        if value.is_deleted or value.is_archived:
            raise serializers.ValidationError("Post is not available.")

        if not value.user.profile.is_active:
            raise serializers.ValidationError("Post is not available.")

        if request and value.user != request.user and value.user.profile.is_private:
            is_follower = Follow.objects.filter(
                from_user=request.user,
                to_user=value.user,
            ).exists()

            if not is_follower:
                raise serializers.ValidationError("Post is private.")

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