from rest_framework import serializers


class APIMessageSerializer(serializers.Serializer):
    detail = serializers.CharField()


class AuthUserResponseSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    phone = serializers.CharField()


class JWTLoginResponseSerializer(serializers.Serializer):
    access = serializers.CharField()
    refresh = serializers.CharField()
    user = AuthUserResponseSerializer()