from django.conf import settings
from django.db import models
from django.utils import timezone


class Category(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='custom_categories',
    )
    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=120, db_index=True)
    description = models.TextField(blank=True, default='')
    cover_image = models.ImageField(upload_to='categories/', null=True, blank=True)
    cover_image_url = models.URLField(blank=True, default='')
    icon = models.CharField(max_length=50, default='Sparkles')
    colour = models.CharField(max_length=20, default='#F6DCE5')
    is_default = models.BooleanField(default=False)
    is_visible = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = 'Categories'
        ordering = ['-is_default', 'name']
        indexes = [
            models.Index(fields=['owner', 'is_visible']),
            models.Index(fields=['slug']),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=['owner', 'slug'],
                name='unique_category_slug_per_owner',
            )
        ]

    def __str__(self):
        return self.name


class Tag(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='tags',
    )
    name = models.CharField(max_length=50)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']
        constraints = [
            models.UniqueConstraint(fields=['user', 'name'], name='unique_tag_per_user')
        ]

    def __str__(self):
        return self.name


class BucketList(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='bucket_lists',
    )
    title = models.CharField(max_length=150)
    description = models.TextField(blank=True, default='')
    cover_image = models.ImageField(upload_to='bucketlists/', null=True, blank=True)
    cover_image_url = models.URLField(blank=True, default='')
    is_default = models.BooleanField(default=False)
    is_archived = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-is_default', '-created_at']
        indexes = [
            models.Index(fields=['user', 'is_archived']),
        ]

    def __str__(self):
        return f'{self.title} ({self.user.email})'


class BucketListItem(models.Model):
    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        IN_PROGRESS = 'in_progress', 'In Progress'
        COMPLETED = 'completed', 'Completed'

    class Priority(models.TextChoices):
        LOW = 'low', 'Low'
        MEDIUM = 'medium', 'Medium'
        HIGH = 'high', 'High'
        DREAM = 'dream', 'Top Dream'

    bucket_list = models.ForeignKey(
        BucketList,
        on_delete=models.CASCADE,
        related_name='items',
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='bucket_list_items',
    )
    category = models.ForeignKey(
        Category,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='items',
    )
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default='')
    cover_image = models.ImageField(upload_to='dreams/', null=True, blank=True)
    cover_image_url = models.URLField(blank=True, default='')
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    priority = models.CharField(
        max_length=20,
        choices=Priority.choices,
        default=Priority.MEDIUM,
        db_index=True,
    )
    target_date = models.DateField(null=True, blank=True, db_index=True)
    location = models.CharField(max_length=200, blank=True, default='')
    estimated_budget = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    actual_expenditure = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    personal_notes = models.TextField(blank=True, default='')
    tags = models.ManyToManyField(Tag, blank=True, related_name='items')
    is_favourite = models.BooleanField(default=False, db_index=True)
    is_archived = models.BooleanField(default=False, db_index=True)
    sort_order = models.PositiveIntegerField(default=0, db_index=True)
    completion_date = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['sort_order', '-created_at']
        indexes = [
            models.Index(fields=['user', 'status', 'is_archived']),
            models.Index(fields=['user', 'category']),
            models.Index(fields=['user', 'target_date']),
        ]

    def save(self, *args, **kwargs):
        if self.status == self.Status.COMPLETED and not self.completion_date:
            self.completion_date = timezone.now()
        elif self.status != self.Status.COMPLETED:
            self.completion_date = None
        super().save(*args, **kwargs)

    def __str__(self):
        return self.title


class Achievement(models.Model):
    code = models.CharField(max_length=60, unique=True)
    title = models.CharField(max_length=120)
    description = models.TextField()
    icon = models.CharField(max_length=50, default='Award')
    colour = models.CharField(max_length=20, default='#F6DCE5')
    threshold = models.PositiveIntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['threshold', 'title']

    def __str__(self):
        return self.title


class UserAchievement(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='achievements',
    )
    achievement = models.ForeignKey(
        Achievement,
        on_delete=models.CASCADE,
        related_name='user_achievements',
    )
    unlocked_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-unlocked_at']
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'achievement'],
                name='unique_user_achievement',
            )
        ]

    def __str__(self):
        return f'{self.user.email} - {self.achievement.code}'
