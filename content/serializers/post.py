from rest_framework import serializers

from content.models import Hashtag, Post
from content.utils.hashtags import extract_hashtag_names


class PostCreateUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Post
        fields = (
            "media",
            "caption",
            "is_archived",
        )

    def create(self, validated_data):
        post = Post.objects.create(**validated_data)
        self._sync_hashtags_from_caption(post)
        return post

    def update(self, instance, validated_data):
        caption_was_updated = "caption" in validated_data

        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        instance.save()

        if caption_was_updated:
            self._sync_hashtags_from_caption(instance)

        return instance

    def _sync_hashtags_from_caption(self, post: Post) -> None:
        hashtag_names = extract_hashtag_names(post.caption)

        hashtags = [
            Hashtag.objects.get_or_create(name=name)[0]
            for name in hashtag_names
        ]

        post.hashtags.set(hashtags)


class PostListSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.profile.username", read_only=True)
    user_image = serializers.ImageField(source="user.profile.image", read_only=True)
    hashtags = serializers.SlugRelatedField(
        many=True,
        read_only=True,
        slug_field="name",
    )
    likes_count = serializers.IntegerField(read_only=True)
    comments_count = serializers.IntegerField(read_only=True)
    is_liked = serializers.SerializerMethodField()
    is_saved = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = (
            "id",
            "username",
            "user_image",
            "media",
            "caption",
            "hashtags",
            "likes_count",
            "comments_count",
            "is_liked",
            "is_saved",
            "is_archived",
            "created_at",
        )

    def get_is_liked(self, obj):
        annotated_value = getattr(obj, "is_liked_by_me", None)

        if annotated_value is not None:
            return annotated_value

        request = self.context.get("request")

        if not request or not request.user.is_authenticated:
            return False

        return obj.likes.filter(user=request.user).exists()

    def get_is_saved(self, obj):
        annotated_value = getattr(obj, "is_saved_by_me", None)

        if annotated_value is not None:
            return annotated_value

        request = self.context.get("request")

        if not request or not request.user.is_authenticated:
            return False

        return obj.saved_by.filter(user=request.user).exists()


class PostRetrieveSerializer(serializers.ModelSerializer):
    user = serializers.PrimaryKeyRelatedField(read_only=True)
    username = serializers.CharField(source="user.profile.username", read_only=True)
    user_image = serializers.ImageField(source="user.profile.image", read_only=True)
    hashtags = serializers.SlugRelatedField(
        many=True,
        read_only=True,
        slug_field="name",
    )
    likes_count = serializers.IntegerField(read_only=True)
    comments_count = serializers.IntegerField(read_only=True)
    is_liked = serializers.SerializerMethodField()
    is_saved = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = (
            "id",
            "user",
            "username",
            "user_image",
            "media",
            "caption",
            "hashtags",
            "likes_count",
            "comments_count",
            "is_liked",
            "is_saved",
            "is_deleted",
            "is_archived",
            "created_at",
            "updated_at",
        )

    def get_is_liked(self, obj):
        annotated_value = getattr(obj, "is_liked_by_me", None)

        if annotated_value is not None:
            return annotated_value

        request = self.context.get("request")

        if not request or not request.user.is_authenticated:
            return False

        return obj.likes.filter(user=request.user).exists()

    def get_is_saved(self, obj):
        annotated_value = getattr(obj, "is_saved_by_me", None)

        if annotated_value is not None:
            return annotated_value

        request = self.context.get("request")

        if not request or not request.user.is_authenticated:
            return False

        return obj.saved_by.filter(user=request.user).exists()