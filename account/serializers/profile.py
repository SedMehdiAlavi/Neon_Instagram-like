from account.models import Profile
from rest_framework import serializers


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

    def validate_username(self, value: str) -> str:
        return value.strip().lower()
    

    
class ProfileRetrieveSerializer(serializers.ModelSerializer):
    user = serializers.PrimaryKeyRelatedField(read_only=True)
    image = serializers.ImageField(read_only=True)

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
            "is_active",
        )
        read_only_fields = fields


class ProfileListSerializer(serializers.ModelSerializer):
    image = serializers.ImageField(read_only=True)

    class Meta:
        model = Profile
        fields = (
            "id",
            "username",
            "full_name",
            "image",
            "is_private",
        )
        read_only_fields = fields