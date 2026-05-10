from drf_spectacular.utils import OpenApiResponse, extend_schema, extend_schema_view
from rest_framework.exceptions import MethodNotAllowed
from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ModelViewSet

from content.models import Comment
from content.permissions import IsCommentOwnerOrPostOwnerOrReadOnly
from content.serializers import CommentRetrieveSerializer


@extend_schema_view(
    retrieve=extend_schema(
        tags=["Comments"],
        summary="Retrieve comment",
        responses=CommentRetrieveSerializer,
    ),
    destroy=extend_schema(
        tags=["Comments"],
        summary="Delete comment",
        responses={204: OpenApiResponse(description="Comment deleted successfully.")},
    ),
)
class CommentViewSet(ModelViewSet):
    permission_classes = [IsAuthenticated, IsCommentOwnerOrPostOwnerOrReadOnly]
    serializer_class = CommentRetrieveSerializer
    http_method_names = ["get", "delete", "head", "options"]

    def get_queryset(self):
        return (
            Comment.objects
            .filter(post__is_deleted=False)
            .select_related("user", "user__profile", "post", "post__user")
            .prefetch_related("replies")
        )

    def list(self, request, *args, **kwargs):
        raise MethodNotAllowed("GET")

    def create(self, request, *args, **kwargs):
        raise MethodNotAllowed("POST")

    def update(self, request, *args, **kwargs):
        raise MethodNotAllowed("PUT")

    def partial_update(self, request, *args, **kwargs):
        raise MethodNotAllowed("PATCH")

    def perform_destroy(self, instance):
        instance.delete()