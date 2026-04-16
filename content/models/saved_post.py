from django.db import models
from core.models import BaseModel
from account.models import CustomUser
from .post import Post


class SavedPost(BaseModel):
    user = models.ForeignKey(
        CustomUser,
        on_delete=models.CASCADE,
        related_name="saved_posts",
    )
    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="saved_by",
    )

    def __str__(self):
        return f"{self.user.id} saved {self.post.id}"

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "post"],
                name="unique_saved_post",
            )
        ]