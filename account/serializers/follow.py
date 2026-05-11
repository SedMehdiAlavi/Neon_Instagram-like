from django.contrib.auth import get_user_model
from rest_framework import serializers

from account.models import Follow

User = get_user_model()


class FollowCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Follow
        fields = ("to_user",)

    def validate_to_user(self, value):
        request = self.context.get("request")

        if request and value == request.user:
            raise serializers.ValidationError("You cannot follow yourself.")

        return value


class FollowSerializer(serializers.ModelSerializer):
    from_user = serializers.PrimaryKeyRelatedField(read_only=True)
    to_user = serializers.PrimaryKeyRelatedField(read_only=True)
    from_username = serializers.CharField(
        source="from_user.profile.username",
        read_only=True,
    )
    to_username = serializers.CharField(
        source="to_user.profile.username",
        read_only=True,
    )

    class Meta:
        model = Follow
        fields = (
            "id",
            "from_user",
            "from_username",
            "to_user",
            "to_username",
            "created_at",
        )
        read_only_fields = fields


class FollowUserSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="profile.username", read_only=True)
    full_name = serializers.CharField(source="profile.full_name", read_only=True)
    image = serializers.ImageField(source="profile.image", read_only=True)
    is_private = serializers.BooleanField(source="profile.is_private", read_only=True)
    is_followed_by_me = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "full_name",
            "image",
            "is_private",
            "is_followed_by_me",
        )

    def get_is_followed_by_me(self, obj):
        request = self.context.get("request")

        if not request or not request.user.is_authenticated:
            return False

        return Follow.objects.filter(
            from_user=request.user,
            to_user=obj,
        ).exists()