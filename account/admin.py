from django.contrib import admin
from .models.custom_user import CustomUser
from .models.profile import Profile
from .models.follow import Follow



# Register your models here.
@admin.register(CustomUser)
class UserAdmin(admin.ModelAdmin):
    pass

@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    pass

@admin.register(Follow)
class FollowAdmin(admin.ModelAdmin):
    pass