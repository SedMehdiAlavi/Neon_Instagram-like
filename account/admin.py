from django.contrib import admin

from account.models import Follow, Profile, User


class ProfileInline(admin.StackedInline):
    model = Profile
    extra = 0
    can_delete = False
    fields = (
        "username",
        "full_name",
        "biography",
        "image",
        "is_private",
        "is_active",
    )


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "phone",
        "is_active_status",
    )
    search_fields = (
        "phone",
    )
    inlines = (
        ProfileInline,
    )

    @admin.display(boolean=True, description="Active")
    def is_active_status(self, obj):
        return getattr(obj, "is_active", True)


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "user",
        "username",
        "full_name",
        "is_private",
        "is_active",
        "created_at",
    )
    list_filter = (
        "is_private",
        "is_active",
        "created_at",
    )
    search_fields = (
        "username",
        "full_name",
        "user__phone",
    )
    autocomplete_fields = (
        "user",
    )
    readonly_fields = (
        "id",
        "created_at",
        "updated_at",
    )
    ordering = (
        "-created_at",
    )


@admin.register(Follow)
class FollowAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "from_user",
        "to_user",
        "created_at",
    )
    list_filter = (
        "created_at",
    )
    search_fields = (
        "from_user__phone",
        "from_user__profile__username",
        "to_user__phone",
        "to_user__profile__username",
    )
    autocomplete_fields = (
        "from_user",
        "to_user",
    )
    readonly_fields = (
        "id",
        "created_at",
        "updated_at",
    )
    ordering = (
        "-created_at",
    )