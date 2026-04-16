from django.db import models
from core.models import BaseModel
from account.models import CustomUser
from django.utils import timezone
from datetime import timedelta



class Story(BaseModel):
    
    user = models.ForeignKey(
    CustomUser,
    on_delete=models.CASCADE,
    related_name="stories",
    )
    
    media = models.FileField(upload_to="stories/")

    text = models.TextField(blank=True)
    
    is_deleted = models.BooleanField(default=False)
    is_archived = models.BooleanField(default=False)
    

    def is_expired(self):
        return timezone.now() >= self.created_at + timedelta(hours=24)

    def __str__(self):
        return f"Story {self.pk} by {self.user.id}"