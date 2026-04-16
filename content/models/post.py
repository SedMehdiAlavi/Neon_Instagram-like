from django.db import models
from core.models import BaseModel
from account.models import CustomUser
from .hashtag import Hashtag

# Create your models here.

class Post(BaseModel):
    
    user = models.ForeignKey(
        CustomUser,
        on_delete=models.CASCADE,
        related_name="posts",
    )
    media = models.FileField(upload_to="posts/")
    
    caption = models.TextField(blank=True)
    
    hashtags = models.ManyToManyField(
        Hashtag,
        related_name="posts",
        blank=True,
    )
    
    is_deleted = models.BooleanField(default=False)
    is_archived = models.BooleanField(default=False)

    def __str__(self):
        return f"Post {self.pk} by {self.user.id}"