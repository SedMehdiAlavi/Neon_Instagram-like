from rest_framework import serializers

from content.models import Hashtag, Post


class PostCreateUpdateSerializer(serializers.ModelSerializer):
    hashtags = serializers.ListField(
        child=serializers.CharField(max_length=100),
        required=False,
        allow_empty=True,
        write_only=True,
    )

    class Meta:
        model = Post
        fields = (
            "media",
            "caption",
            "hashtags",
            "is_archived",
        )

    def create(self, validated_data):
        hashtag_names = validated_data.pop("hashtags", [])
        post = Post.objects.create(**validated_data)
        self._set_hashtags(post=post, hashtag_names=hashtag_names)
        return post

    def update(self, instance, validated_data):
        hashtag_names = validated_data.pop("hashtags", None)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        instance.save()

        if hashtag_names is not None:
            self._set_hashtags(post=instance, hashtag_names=hashtag_names)

        return instance

    def validate_hashtags(self, value):
        return [
            name.strip().lower().lstrip("#")
            for name in value
            if name.strip().lstrip("#")
        ]

    def _set_hashtags(self, post, hashtag_names):
        hashtags = [
            Hashtag.objects.get_or_create(name=name)[0]
            for name in dict.fromkeys(hashtag_names)
        ]
        post.hashtags.set(hashtags)


class PostListSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.profile.username", read_only=True)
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