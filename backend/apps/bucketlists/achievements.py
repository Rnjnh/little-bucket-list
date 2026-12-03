from apps.memories.models import Memory
from apps.social.models import Notification
from .models import Achievement, BucketListItem, UserAchievement


def evaluate_user_achievements(user):
    """
    Evaluate all achievement conditions for a user and unlock only those
    whose conditions are genuinely satisfied. Returns newly unlocked codes.
    """
    items = BucketListItem.objects.filter(user=user, is_archived=False)
    total_dreams = items.count()
    completed_dreams = items.filter(status=BucketListItem.Status.COMPLETED).count()
    travel_completed = items.filter(
        status=BucketListItem.Status.COMPLETED,
        category__slug='travel-adventure',
    ).count()
    memories_count = Memory.objects.filter(user=user).count()

    checks = {
        'first_dream_added': (total_dreams >= 1, total_dreams),
        'first_dream_completed': (completed_dreams >= 1, completed_dreams),
        'dream_collector_10': (total_dreams >= 10, total_dreams),
        'little_adventurer_5': (travel_completed >= 5, travel_completed),
        'memory_keeper_10': (memories_count >= 10, memories_count),
        'goal_getter_10': (completed_dreams >= 10, completed_dreams),
        'dream_big_50': (total_dreams >= 50, total_dreams),
    }

    already_unlocked = set(
        UserAchievement.objects.filter(user=user).values_list('achievement__code', flat=True)
    )
    newly_unlocked = []

    for achievement in Achievement.objects.all():
        satisfied, _ = checks.get(achievement.code, (False, 0))
        if satisfied and achievement.code not in already_unlocked:
            UserAchievement.objects.create(user=user, achievement=achievement)
            newly_unlocked.append(achievement)
            Notification.objects.create(
                user=user,
                notification_type=Notification.Type.ACHIEVEMENT,
                title=f'Achievement Unlocked: {achievement.title}',
                message=achievement.description,
                link='/app/achievements',
            )

    return newly_unlocked


def get_achievement_progress(user):
    items = BucketListItem.objects.filter(user=user, is_archived=False)
    total_dreams = items.count()
    completed_dreams = items.filter(status=BucketListItem.Status.COMPLETED).count()
    travel_completed = items.filter(
        status=BucketListItem.Status.COMPLETED,
        category__slug='travel-adventure',
    ).count()
    memories_count = Memory.objects.filter(user=user).count()

    return {
        'first_dream_added': total_dreams,
        'first_dream_completed': completed_dreams,
        'dream_collector_10': total_dreams,
        'little_adventurer_5': travel_completed,
        'memory_keeper_10': memories_count,
        'goal_getter_10': completed_dreams,
        'dream_big_50': total_dreams,
    }
