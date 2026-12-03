from django.conf import settings
from django.db import models


class Memory(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='memories',
    )
    bucket_list_item = models.ForeignKey(
        'bucketlists.BucketListItem',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='memories',
    )
    title = models.CharField(max_length=200)
    caption = models.CharField(max_length=255, blank=True, default='')
    description = models.TextField(blank=True, default='')
    reflection = models.TextField(blank=True, default='')
    memory_date = models.DateField(null=True, blank=True, db_index=True)
    location = models.CharField(max_length=200, blank=True, default='')
    mood = models.CharField(max_length=50, blank=True, default='Joyful')
    is_favourite = models.BooleanField(default=False)
    is_public = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = 'Memories'
        ordering = ['-memory_date', '-created_at']
        indexes = [
            models.Index(fields=['user', 'memory_date']),
        ]

    def __str__(self):
        return self.title


class MemoryPhoto(models.Model):
    memory = models.ForeignKey(
        Memory,
        on_delete=models.CASCADE,
        related_name='photos',
    )
    image = models.ImageField(upload_to='memories/', null=True, blank=True)
    image_url = models.URLField(blank=True, default='')
    caption = models.CharField(max_length=255, blank=True, default='')
    sort_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['sort_order', 'id']

    def __str__(self):
        return f'Photo for {self.memory.title}'
