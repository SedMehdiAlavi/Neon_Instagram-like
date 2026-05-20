from rest_framework import serializers

from account.models import Follow, Profile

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
    is_followed_by_me = serializers.SerializerMethodField()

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
        )


    def get_is_followed_by_me(self, obj):
        request = self.context.get("request")

        if not request or not request.user.is_authenticated:
            return False

        return Follow.objects.filter(
            from_user=request.user,
            to_user=obj.user,
        ).exists()
        
    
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