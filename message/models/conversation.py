from django.db import models
from django.db.models import F, Q

from account.models import User
from core.models import BaseModel


class Conversation(BaseModel):
    user_a = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="conversations_as_a",
    )
    user_b = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="conversations_as_b",
    )
    is_deleted = models.BooleanField(default=False)

    def save(self, *args, **kwargs):
        if self.user_a_id and self.user_b_id and self.user_a_id > self.user_b_id:
            self.user_a_id, self.user_b_id = self.user_b_id, self.user_a_id

        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.user_a_id}-{self.user_b_id}"

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user_a", "user_b"],
                name="unique_direct_conversation",
            ),
            models.CheckConstraint(
                condition=~Q(user_a=F("user_b")),
                name="prevent_self_conversation",
            ),
        ]