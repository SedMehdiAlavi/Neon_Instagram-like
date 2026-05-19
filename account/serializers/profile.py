from rest_framework import serializers

from account.models import Profile


class ProfileUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Profile
        fields = (
            "username",
            "full_name",
            "biography",
            "image",
            "is_private",
        )


class ProfileListSerializer(serializers.ModelSerializer):
    user = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = Profile
        fields = (
            "id",
            "user",
            "username",
            "full_name",
            "image",
            "is_private",
        )


class ProfileRetrieveSerializer(serializers.ModelSerializer):
    user = serializers.PrimaryKeyRelatedField(read_only=True)
    phone = serializers.CharField(source="user.phone", read_only=True)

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
            "is_active",
            "created_at",
            "updated_at",
        )