from rest_framework import serializers


class OTPSerializer(serializers.Serializer):
    phone = serializers.CharField(max_length=10)
    otp = serializers.CharField(
        max_length=6,
        min_length=6,
        required=False,
        allow_blank=False,
    )

    def __init__(self, *args, **kwargs):
        self.require_otp = kwargs.pop("require_otp", False)
        super().__init__(*args, **kwargs)

    def validate_phone(self, value: str) -> str:
        value = value.strip()

        if not value.startswith("9") or len(value) != 10 or not value.isdigit():
            raise serializers.ValidationError("Invalid phone number")

        return value

    def validate_otp(self, value: str) -> str:
        if not value.isdigit():
            raise serializers.ValidationError("Invalid OTP")

        return value

    def validate(self, attrs: dict) -> dict:
        if self.require_otp and not attrs.get("otp"):
            raise serializers.ValidationError({"otp": "OTP is required"})

        return attrs
    