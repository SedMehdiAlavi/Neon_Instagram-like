from django.db import models
from core.models import BaseModel
from account.models import User
from .conversation import Conversation


class DirectMessage(BaseModel):
    
    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.CASCADE,
        related_name="messages",
    )
    
    owner = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="sent_direct_messages",
    )
    
    text = models.TextField()

    def __str__(self):
        return f"Message {self.pk} in conversation {self.conversation.id}"

    class Meta:
        ordering = ["created_at"]