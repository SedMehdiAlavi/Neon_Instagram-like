from django.db import models
from core.models import BaseModel
from account.models import User
from .post import Post

class Watch(BaseModel):
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="watches",
    )
    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="watches",
    )

    def __str__(self):
        return f"{self.user.id} watches {self.post.id}"

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "post"],
                name="unique_post_watch",
            )
        ]