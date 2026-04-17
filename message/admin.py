from django.contrib import admin
from .models import *

# Register your models here.

@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    list_display = ('id','user_a', 'user_b')
    search_fields=('id','user_a', 'user_b',)
    
    
@admin.register(DirectMessage)
class DirectMessageAdmin(admin.ModelAdmin):
    list_display = ('id','conversation', 'owner', 'text', )
    search_fields=('id','conversation', 'owner', 'text', )