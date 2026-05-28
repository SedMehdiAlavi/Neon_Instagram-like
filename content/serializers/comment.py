from rest_framework import serializers

from content.models import Comment


class CommentCreateSerializer(serializers.Serializer):
    text = serializers.CharField(
        max_length=1000,
        allow_blank=False,
        trim_whitespace=True,
    )
    reply = serializers.PrimaryKeyRelatedField(
        queryset=Comment.objects.filter(is_deleted=False).select_related("post"),
        required=False,
        allow_null=True,
    )
    parent = serializers.PrimaryKeyRelatedField(
        queryset=Comment.objects.filter(is_deleted=False).select_related("post"),
        required=False,
        allow_null=True,
        write_only=True,
    )

    def validate(self, attrs):
        post = self.context["post"]
        reply = attrs.get("reply")
        parent = attrs.pop("parent", None)

        if reply and parent and reply.id != parent.id:
            raise serializers.ValidationError(
                "Use only one parent comment for a reply."
            )

        reply = reply or parent

        if reply:
            if reply.post_id != post.id:
                raise serializers.ValidationError(
                    "Reply comment must belong to the same post."
                )

            if reply.reply_id:
                raise serializers.ValidationError(
                    "You can only reply to top-level comments."
                )

        attrs["reply"] = reply
        return attrs

    def create(self, validated_data):
        return Comment.objects.create(**validated_data)


class CommentReplySerializer(serializers.ModelSerializer):
    user = serializers.PrimaryKeyRelatedField(read_only=True)
    username = serializers.CharField(source="user.profile.username", read_only=True)
    user_image = serializers.ImageField(source="user.profile.image", read_only=True)

    class Meta:
        model = Comment
        fields = (
            "id",
            "user",
            "username",
            "user_image",
            "post",
            "text",
            "reply",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields


class CommentListSerializer(serializers.ModelSerializer):
    user = serializers.PrimaryKeyRelatedField(read_only=True)
    username = serializers.CharField(source="user.profile.username", read_only=True)
    user_image = serializers.ImageField(source="user.profile.image", read_only=True)
    replies_count = serializers.SerializerMethodField()
    preview_replies = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = (
            "id",
            "user",
            "username",
            "user_image",
            "post",
            "text",
            "reply",
            "replies_count",
            "preview_replies",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields

    def get_replies_count(self, obj):
        if hasattr(obj, "replies_count_value"):
            return obj.replies_count_value

        return obj.replies.filter(is_deleted=False).count()

    def get_preview_replies(self, obj):
        reply = (
            obj.replies
            .filter(is_deleted=False)
            .select_related("user", "user__profile")
            .order_by("created_at")
            .first()
        )

        if not reply:
            return []

        return CommentReplySerializer(
            [reply],
            many=True,
            context=self.context,
        ).data


class CommentRetrieveSerializer(CommentListSerializer):
    replies = serializers.SerializerMethodField()

    class Meta(CommentListSerializer.Meta):
        fields = CommentListSerializer.Meta.fields + ("replies",)

    def get_replies(self, obj):
        replies = (
            obj.replies
            .filter(is_deleted=False)
            .select_related("user", "user__profile")
            .order_by("created_at")
        )

        return CommentReplySerializer(
            replies,
            many=True,
            context=self.context,
        ).data