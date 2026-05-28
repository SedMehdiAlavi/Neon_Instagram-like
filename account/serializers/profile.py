from rest_framework import serializers

from account.models import Follow, Profile
from account.utils.visibility import can_view_user_content
from content.models import Post


class ProfileUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Profile
        fields = (
            "username",
            "full_name",
            "biography",
            "image",
            "is_private",
            "is_active",
        )


class ProfileCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Profile
        fields = (
            "username",
            "full_name",
            "biography",
            "image",
            "is_private",
        )

    def validate_username(self, value):
        return value.strip().lower()

    def validate(self, attrs):
        request = self.context.get("request")

        if request and Profile.objects.filter(user=request.user).exists():
            raise serializers.ValidationError("Profile already exists.")

        return attrs

    def create(self, validated_data):
        request = self.context["request"]
        return Profile.objects.create(user=request.user, **validated_data)


class ProfileListSerializer(serializers.ModelSerializer):
    user = serializers.PrimaryKeyRelatedField(read_only=True)
    is_followed_by_me = serializers.SerializerMethodField()
    followers_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()
    posts_count = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = (
            "id",
            "user",
            "username",
            "full_name",
            "image",
            "is_private",
            "is_followed_by_me",
            "followers_count",
            "following_count",
            "posts_count",
        )

    def get_is_followed_by_me(self, obj):
        request = self.context.get("request")

        if not request or not request.user.is_authenticated:
            return False

        return Follow.objects.filter(
            from_user=request.user,
            to_user=obj.user,
        ).exists()

    def get_followers_count(self, obj) -> int:
        return Follow.objects.filter(to_user=obj.user).count()

    def get_following_count(self, obj) -> int:
        return Follow.objects.filter(from_user=obj.user).count()

    def get_posts_count(self, obj) -> int:
        return Post.objects.filter(
            user=obj.user,
            is_deleted=False,
            is_archived=False,
        ).count()


class ProfileRetrieveSerializer(serializers.ModelSerializer):
    user = serializers.PrimaryKeyRelatedField(read_only=True)
    phone = serializers.CharField(source="user.phone", read_only=True)
    is_followed_by_me = serializers.SerializerMethodField()
    followers_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()
    posts_count = serializers.SerializerMethodField()
    can_view_content = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = (
            "id",
            "user",
            "phone",
            "username",
            "full_name",
            "biography",
            "image",
            "is_private",
            "is_followed_by_me",
            "followers_count",
            "following_count",
            "posts_count",
            "can_view_content",
            "is_active",
            "created_at",
            "updated_at",
        )

    def get_is_followed_by_me(self, obj) -> bool:
        request = self.context.get("request")

        if not request or not request.user.is_authenticated:
            return False

        return Follow.objects.filter(
            from_user=request.user,
            to_user=obj.user,
        ).exists()

    def get_followers_count(self, obj) -> int:
        return Follow.objects.filter(to_user=obj.user).count()

    def get_following_count(self, obj) -> int:
        return Follow.objects.filter(from_user=obj.user).count()

    def get_posts_count(self, obj) -> int:
        return Post.objects.filter(
            user=obj.user,
            is_deleted=False,
            is_archived=False,
        ).count()

    def get_can_view_content(self, obj) -> bool:
        request = self.context.get("request")

        if not request:
            return False

        return can_view_user_content(request.user, obj.user)


class ProfilePublicRetrieveSerializer(serializers.ModelSerializer):
    user = serializers.PrimaryKeyRelatedField(read_only=True)
    is_followed_by_me = serializers.SerializerMethodField()
    followers_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()
    posts_count = serializers.SerializerMethodField()
    can_view_content = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = (
            "id",
            "user",
            "username",
            "full_name",
            "biography",
            "image",
            "is_private",
            "is_followed_by_me",
            "followers_count",
            "following_count",
            "posts_count",
            "can_view_content",
            "is_active",
            "created_at",
            "updated_at",
        )

    def get_is_followed_by_me(self, obj) -> bool:
        request = self.context.get("request")

        if not request or not request.user.is_authenticated:
            return False

        return Follow.objects.filter(
            from_user=request.user,
            to_user=obj.user,
        ).exists()

    def get_followers_count(self, obj) -> int:
        return Follow.objects.filter(to_user=obj.user).count()

    def get_following_count(self, obj) -> int:
        return Follow.objects.filter(from_user=obj.user).count()

    def get_posts_count(self, obj) -> int:
        return Post.objects.filter(
            user=obj.user,
            is_deleted=False,
            is_archived=False,
        ).count()

    def get_can_view_content(self, obj) -> bool:
        request = self.context.get("request")

        if not request:
            return False

        return can_view_user_content(request.user, obj.user)