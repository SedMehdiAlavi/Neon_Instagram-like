from django.contrib import admin

from message.models import Conversation, DirectMessage


@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "user_a",
        "user_b",
        "messages_count",
        "created_at",
        "updated_at",
    )
    list_filter = (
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

    @admin.display(description="Messages")
    def messages_count(self, obj):
        return obj.messages.count()


@admin.register(DirectMessage)
class DirectMessageAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "conversation",
        "owner",
        "short_text",
        "created_at",
    )
    list_filter = (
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

    @admin.display(description="Text")
    def short_text(self, obj):
        return obj.text[:60]