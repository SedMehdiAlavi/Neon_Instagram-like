from django.contrib.auth.models import AbstractBaseUser,BaseUserManager, PermissionsMixin
from django.db import models



class UserManager(BaseUserManager):
    def create_user(self, phone_number: str, **extra_fields):
        if not phone_number:
            raise ValueError("phone_number is required")

        user = self.model(
            phone_number=self.normalize_phone(phone_number),
            **extra_fields,
        )
        user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_superuser(self, phone_number: str, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_active", True)

        if extra_fields.get("is_staff") is not True:
            raise ValueError("superuser must have is_staff=True")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("superuser must have is_superuser=True")

        return self.create_user(phone_number=phone_number, **extra_fields)

    @staticmethod
    def normalize_phone(phone_number: str) -> str:
        return phone_number.strip().replace(" ", "")


class User(AbstractBaseUser, PermissionsMixin):
    password = None

    phone_number = models.CharField(max_length=10, unique=True)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = "phone_number"
    REQUIRED_FIELDS = []

    def __str__(self) -> str:
        return self.phone_number