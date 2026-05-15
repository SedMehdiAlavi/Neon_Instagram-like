from django.contrib import admin

from content.models import Comment, Hashtag, Like, Post, SavedPost, Story


@admin.action(description="Archive selected items")
def archive_items(modeladmin, request, queryset):
    queryset.update(is_archived=True)


@admin.action(description="Unarchive selected items")
def unarchive_items(modeladmin, request, queryset):
    queryset.update(is_archived=False)


@admin.action(description="Soft delete selected items")
def soft_delete_items(modeladmin, request, queryset):
    queryset.update(is_deleted=True)


@admin.action(description="Restore selected items")
def restore_items(modeladmin, request, queryset):
    queryset.update(is_deleted=False)


@admin.register(Hashtag)
class HashtagAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "name",
        "posts_count",
        "created_at",
    )
    search_fields = (
        "name",
    )
    readonly_fields = (
        "id",
        "created_at",
        "updated_at",
    )
    ordering = (
        "name",
    )

    @admin.display(description="Posts")
    def posts_count(self, obj):
        return obj.posts.count()


@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "user",
        "short_caption",
        "likes_count",
        "comments_count",
        "is_deleted",
        "is_archived",
        "created_at",
    )
    list_filter = (
        "is_deleted",
        "is_archived",
        "created_at",
    )
    search_fields = (
        "caption",
        "user__phone",
        "user__profile__username",
        "hashtags__name",
    )
    autocomplete_fields = (
        "user",
        "hashtags",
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
        archive_items,
        unarchive_items,
        soft_delete_items,
        restore_items,
    )

    @admin.display(description="Caption")
    def short_caption(self, obj):
        if not obj.caption:
            return "-"

        return obj.caption[:50]

    @admin.display(description="Likes")
    def likes_count(self, obj):
        return obj.likes.count()

    @admin.display(description="Comments")
    def comments_count(self, obj):
        return obj.comments.filter(is_deleted=False).count()


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "post",
        "user",
        "short_text",
        "reply",
        "is_deleted",
        "created_at",
    )
    list_filter = (
        "is_deleted",
        "created_at",
    )
    search_fields = (
        "text",
        "user__phone",
        "user__profile__username",
        "post__caption",
    )
    autocomplete_fields = (
        "post",
        "user",
        "reply",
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
        return obj.text[:50]


@admin.register(Like)
class LikeAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "user",
        "post",
        "created_at",
    )
    list_filter = (
        "created_at",
    )
    search_fields = (
        "user__phone",
        "user__profile__username",
        "post__caption",
    )
    autocomplete_fields = (
        "user",
        "post",
    )
    readonly_fields = (
        "id",
        "created_at",
        "updated_at",
    )
    ordering = (
        "-created_at",
    )


@admin.register(SavedPost)
class SavedPostAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "user",
        "post",
        "created_at",
    )
    list_filter = (
        "created_at",
    )
    search_fields = (
        "user__phone",
        "user__profile__username",
        "post__caption",
    )
    autocomplete_fields = (
        "user",
        "post",
    )
    readonly_fields = (
        "id",
        "created_at",
        "updated_at",
    )
    ordering = (
        "-created_at",
    )


@admin.register(Story)
class StoryAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "user",
        "short_text",
        "is_deleted",
        "is_archived",
        "is_expired_status",
        "created_at",
    )
    list_filter = (
        "is_deleted",
        "is_archived",
        "created_at",
    )
    search_fields = (
        "text",
        "user__phone",
        "user__profile__username",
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
    actions = (
        archive_items,
        unarchive_items,
        soft_delete_items,
        restore_items,
    )

    @admin.display(description="Text")
    def short_text(self, obj):
        if not obj.text:
            return "-"

        return obj.text[:50]

    @admin.display(boolean=True, description="Expired")
    def is_expired_status(self, obj):
        return obj.is_expired()