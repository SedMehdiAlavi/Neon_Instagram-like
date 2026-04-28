from django.contrib import admin
from .models import *



# Register your models here.
@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ('id','phone',)
    search_fields=('id','phone',)

@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ('id','username','full_name',)
    search_fields=('id','username','full_name',)

@admin.register(Follow)
class FollowAdmin(admin.ModelAdmin):
    pass