from django.db import models
from core.models import BaseModel
from account.models import CustomUser
from django.db.models import Q, F



# Create your models here.
class Conversation(BaseModel):
    
    user_a = models.ForeignKey(
        CustomUser,
        on_delete=models.CASCADE,
        related_name="conversations_as_a",
    )
    
    user_b = models.ForeignKey(
        CustomUser,
        on_delete=models.CASCADE,
        related_name="conversations_as_b",
    )

    def save(self, *args, **kwargs):
        if self.user_a.id > self.user_b.id:
            self.user_a.id, self.user_b.id = self.user_b.id, self.user_a.id
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.user_a.id}-{self.user_b.id}"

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