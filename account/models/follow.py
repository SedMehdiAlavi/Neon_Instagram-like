from django.db import models
from core.models import BaseModel
from .custom_user import CustomUser
from django.db.models import Q, F


class Follow(BaseModel):
    from_user = models.ForeignKey(
        CustomUser,
        on_delete=models.CASCADE,
        related_name="followers",
    )
    to_user = models.ForeignKey(
        CustomUser,
        on_delete=models.CASCADE,
        related_name="followings",
    )

    def __str__(self):
        return f"{self.from_user.id} -> {self.to_user.id}" 

    class Meta:
            
        constraints = [
            models.UniqueConstraint(
                fields=["from_user", "to_user"],
                name="unique_follow_relation",
            ),
            models.CheckConstraint(
                condition=~Q(from_user=F("to_user")),
                name="prevent_self_follow",
            ),
        ]