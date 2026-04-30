from django.db import IntegrityError
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.generics import DestroyAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from content.models import Like, Post
from content.serializers import LikeSerializer




class PostLikeAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, post_id):
        post = get_object_or_404(
            Post,
            id=post_id,
            is_deleted=False,
            is_archived=False,
        )

        try:
            like, created = Like.objects.get_or_create(
                user=request.user,
                post=post,
            )
        except IntegrityError:
            like = Like.objects.get(user=request.user, post=post)
            created = False

        serializer = LikeSerializer(like)

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED,
        )
        
        
        
class PostUnlikeAPIView(DestroyAPIView):
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Like.objects.filter(user=self.request.user)

    def get_object(self):
        return get_object_or_404(
            self.get_queryset(),
            post_id=self.kwargs["post_id"],
            post__is_deleted=False,
        )

    def delete(self, request, *args, **kwargs):
        like = self.get_object()
        like.delete()

        return Response(status=status.HTTP_204_NO_CONTENT)