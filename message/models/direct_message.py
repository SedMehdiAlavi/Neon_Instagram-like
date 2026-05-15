from django.db import models

from account.models import User
from core.models import BaseModel
from message.models.conversation import Conversation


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
    is_deleted = models.BooleanField(default=False)

    def __str__(self):
        return f"Message {self.pk} in conversation {self.conversation_id}"

    class Meta:
        ordering = ["created_at", "id"]