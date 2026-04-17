from django.contrib import admin
from .models import *
# Register your models here.

@admin.register(Hashtag)
class HashtagAdmin(admin.ModelAdmin):
    list_display = ('id','name',)
    search_fields=('id','name',)
    
@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = ('id','user',)
    search_fields=('id','user',)
    

@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ('id','user','text',)
    search_fields=('id','user','text',) 
    

@admin.register(Like)
class LikeAdmin(admin.ModelAdmin):
    list_display = ('id','user','post',)
    search_fields=('id','user','post',)
    
    
@admin.register(Story)
class StoryAdmin(admin.ModelAdmin):
    list_display = ('id','user',)
    search_fields=('id','user',) 
    
    
@admin.register(SavedPost)
class SavedPostAdmin(admin.ModelAdmin):
    list_display = ('id','user','post',)
    search_fields=('id','user','post',) 