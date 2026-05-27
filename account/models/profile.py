from core.models import BaseModel
from django.db import models
from .custom_user import User
from account.validators import username_validator


class Profile(BaseModel):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="profile",
    )
    username = models.CharField(
        max_length=50,
        unique=True,
        validators=[username_validator],
)
    
    full_name = models.CharField(max_length=255, null=True, blank=True)
    
    biography = models.TextField(blank=True, null=True)
    
    image = models.ImageField(
        upload_to="profiles/",
        null=True,
        blank=True,
    )
    
    is_private = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    
    
    def clean(self):
        super().clean()

        if self.username:
            self.username = self.username.strip().lower()
    
    
    # def save(self, *args, **kwargs):
    #     if not self.username and self.user_id:
    #         self.username = self.user.phone

    #     super().save(*args, **kwargs)

    def __str__(self):
        return self.username
