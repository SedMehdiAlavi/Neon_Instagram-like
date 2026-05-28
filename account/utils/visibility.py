from django.db.models import Q

from account.models import Follow


def followed_user_ids(user):
    return Follow.objects.filter(
        from_user=user,
        to_user__profile__is_active=True,
    ).values("to_user_id")


def can_view_user_content(viewer, target_user) -> bool:
    if not viewer or not viewer.is_authenticated or not target_user:
        return False

    if viewer == target_user:
        return True

    profile = getattr(target_user, "profile", None)

    if not profile or not profile.is_active:
        return False

    if not profile.is_private:
        return True

    return Follow.objects.filter(
        from_user=viewer,
        to_user=target_user,
    ).exists()


def visible_profile_q(user):
    return (
        Q(user=user)
        | Q(is_private=False)
        | Q(user_id__in=followed_user_ids(user))
    )


def visible_post_owner_q(user):
    return (
        Q(user=user)
        | Q(user__profile__is_private=False)
        | Q(user_id__in=followed_user_ids(user))
    )


def visible_related_post_owner_q(user):
    return (
        Q(post__user=user)
        | Q(post__user__profile__is_private=False)
        | Q(post__user_id__in=followed_user_ids(user))
    )