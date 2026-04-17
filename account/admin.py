from django.contrib import admin
from .models import *



# Register your models here.
@admin.register(CustomUser)
class UserAdmin(admin.ModelAdmin):
    list_display = ('id','phone_number','email',)
    search_fields=('id','phone_number','email',) 

@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ('id','username','full_name',)
    search_fields=('id','username','full_name',)

@admin.register(Follow)
class FollowAdmin(admin.ModelAdmin):
    pass