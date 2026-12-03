import uuid
from django.conf import settings
from django.db import models


class SharedList(models.Model):
    class Visibility(models.TextChoices):
        PRIVATE = 'private', 'Private'
        UNLISTED = 'unlisted', 'Unlisted'
        PUBLIC = 'public', 'Public'

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='shared_lists',
    )
    bucket_list = models.ForeignKey(
        'bucketlists.BucketList',
        on_delete=models.CASCADE,
        related_name='shares',
    )
    share_token = models.UUIDField(default=uuid.uuid4, unique=True, db_index=True)
    visibility = models.CharField(
        max_length=20,
        choices=Visibility.choices,
        default=Visibility.UNLISTED,
        db_index=True,
    )
    title_override = models.CharField(max_length=160, blank=True, default='')
    show_budget = models.BooleanField(default=False)
    show_notes = models.BooleanField(default=False)
    show_memories = models.BooleanField(default=True)
    views_count = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'bucket_list'],
                name='unique_share_per_bucket_list',
            )
        ]

    def __str__(self):
        return f'{self.bucket_list.title} ({self.visibility})'


class Notification(models.Model):
    class Type(models.TextChoices):
        UPCOMING_DATE = 'upcoming_date', 'Upcoming Target Date'
        SCHEDULED_ACTIVITY = 'scheduled_activity', 'Scheduled Activity'
        ACHIEVEMENT = 'achievement', 'Achievement Unlocked'
        MONTHLY_SUMMARY = 'monthly_summary', 'Monthly Summary'
        SHARED_UPDATE = 'shared_update', 'Shared List Update'
        SYSTEM = 'system', 'System'

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='notifications',
    )
    notification_type = models.CharField(max_length=30, choices=Type.choices, default=Type.SYSTEM)
    title = models.CharField(max_length=180)
    message = models.TextField()
    link = models.CharField(max_length=255, blank=True, default='')
    is_read = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'is_read']),
        ]

    def __str__(self):
        return f'{self.user.email}: {self.title}'


class ReportedContent(models.Model):
    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        REVIEWED = 'reviewed', 'Reviewed'
        REMOVED = 'removed', 'Removed'
        DISMISSED = 'dismissed', 'Dismissed'

    reporter = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='reports_filed',
    )
    shared_list = models.ForeignKey(
        SharedList,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='reports',
    )
    memory = models.ForeignKey(
        'memories.Memory',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='reports',
    )
    reason = models.TextField()
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING, db_index=True)
    admin_notes = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
