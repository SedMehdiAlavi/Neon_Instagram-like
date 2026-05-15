from django.contrib import admin

from message.models import Conversation, DirectMessage


@admin.action(description="Soft delete selected items")
def soft_delete_items(modeladmin, request, queryset):
    queryset.update(is_deleted=True)


@admin.action(description="Restore selected items")
def restore_items(modeladmin, request, queryset):
    queryset.update(is_deleted=False)


@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "user_a",
        "user_b",
        "messages_count",
        "is_deleted",
        "created_at",
        "updated_at",
    )
    list_filter = (
        "is_deleted",
        "created_at",
        "updated_at",
    )
    search_fields = (
        "user_a__phone",
        "user_a__profile__username",
        "user_b__phone",
        "user_b__profile__username",
    )
    autocomplete_fields = (
        "user_a",
        "user_b",
    )
    readonly_fields = (
        "id",
        "created_at",
        "updated_at",
    )
    ordering = (
        "-updated_at",
    )
    actions = (
        soft_delete_items,
        restore_items,
    )

    @admin.display(description="Messages")
    def messages_count(self, obj):
        return obj.messages.filter(is_deleted=False).count()


@admin.register(DirectMessage)
class DirectMessageAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "conversation",
        "owner",
        "short_text",
        "is_deleted",
        "created_at",
    )
    list_filter = (
        "is_deleted",
        "created_at",
    )
    search_fields = (
        "text",
        "owner__phone",
        "owner__profile__username",
        "conversation__user_a__phone",
        "conversation__user_b__phone",
    )
    autocomplete_fields = (
        "conversation",
        "owner",
    )
    readonly_fields = (
        "id",
        "created_at",
        "updated_at",
    )
    ordering = (
        "-created_at",
    )
    actions = (
        soft_delete_items,
        restore_items,
    )

    @admin.display(description="Text")
    def short_text(self, obj):
        return obj.text[:60]