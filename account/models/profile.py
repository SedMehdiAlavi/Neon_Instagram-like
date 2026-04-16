from core.models import BaseModel
from django.db import models
from .custom_user import CustomUser

class Profile(BaseModel):
    user = models.OneToOneField(
        CustomUser,
        on_delete=models.CASCADE,
        related_name="profile",
    )
    username = models.CharField(
        max_length=50,
        unique=True,
        db_index=True,
    )
    full_name = models.CharField(max_length=255, blank=True)
    biography = models.TextField(blank=True)
    image = models.ImageField(
        upload_to="profiles/",
        null=True,
        blank=True,
    )
    is_private = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.username
