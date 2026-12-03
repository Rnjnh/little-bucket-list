from django.conf import settings
from django.db import models


class InspirationCollection(models.Model):
    title = models.CharField(max_length=160)
    slug = models.SlugField(max_length=180, unique=True)
    description = models.TextField(blank=True, default='')
    cover_image = models.ImageField(upload_to='collections/', null=True, blank=True)
    cover_image_url = models.URLField(blank=True, default='')
    is_featured = models.BooleanField(default=False, db_index=True)
    is_seasonal = models.BooleanField(default=False)
    season_tag = models.CharField(max_length=40, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-is_featured', '-created_at']

    def __str__(self):
        return self.title


class InspirationIdea(models.Model):
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default='')
    category = models.ForeignKey(
        'bucketlists.Category',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='inspiration_ideas',
    )
    collection = models.ForeignKey(
        InspirationCollection,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='ideas',
    )
    cover_image = models.ImageField(upload_to='inspiration/', null=True, blank=True)
    cover_image_url = models.URLField(blank=True, default='')
    location = models.CharField(max_length=180, blank=True, default='')
    estimated_budget = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    is_featured = models.BooleanField(default=False, db_index=True)
    is_trending = models.BooleanField(default=False, db_index=True)
    is_editors_pick = models.BooleanField(default=False, db_index=True)
    liked_by = models.ManyToManyField(
        settings.AUTH_USER_MODEL,
        blank=True,
        related_name='liked_ideas',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-is_featured', '-is_trending', '-created_at']
        indexes = [
            models.Index(fields=['is_featured', 'is_trending', 'is_editors_pick']),
        ]

    @property
    def likes_count(self):
        return self.liked_by.count()

    def __str__(self):
        return self.title


class SavedIdea(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='saved_ideas',
    )
    idea = models.ForeignKey(
        InspirationIdea,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='saved_by_users',
    )
    custom_title = models.CharField(max_length=200, blank=True, default='')
    custom_notes = models.TextField(blank=True, default='')
    collection_name = models.CharField(max_length=100, default='Saved Wishlist')
    category = models.ForeignKey(
        'bucketlists.Category',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='saved_ideas',
    )
    location = models.CharField(max_length=180, blank=True, default='')
    image_url = models.URLField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'collection_name']),
        ]

    def __str__(self):
        return self.idea.title if self.idea else (self.custom_title or 'Saved Item')
