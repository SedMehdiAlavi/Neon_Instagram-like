from rest_framework import serializers

from content.models import Comment


class CommentCreateSerializer(serializers.ModelSerializer):
    reply = serializers.PrimaryKeyRelatedField(
        queryset=Comment.objects.filter(is_deleted=False).select_related("post"),
        required=False,
        allow_null=True,
    )

    class Meta:
        model = Comment
        fields = (
            "text",
            "reply",
        )

    def validate_reply(self, value):
        post = self.context["post"]

        if value and value.post_id != post.id:
            raise serializers.ValidationError(
                "Reply comment must belong to the same post."
            )

        return value


class CommentNestedSerializer(serializers.ModelSerializer):
    user = serializers.PrimaryKeyRelatedField(read_only=True)
    username = serializers.CharField(source="user.profile.username", read_only=True)
    replies = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = (
            "id",
            "user",
            "username",
            "post",
            "text",
            "reply",
            "replies",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields

    def get_replies(self, obj):
        replies = (
            obj.replies
            .filter(is_deleted=False)
            .select_related("user", "user__profile")
            .order_by("created_at")
        )

        return CommentNestedSerializer(
            replies,
            many=True,
            context=self.context,
        ).data


class CommentListSerializer(CommentNestedSerializer):
    pass


class CommentRetrieveSerializer(CommentNestedSerializer):
    pass