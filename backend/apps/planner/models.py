from django.conf import settings
from django.db import models


class CalendarEvent(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='calendar_events',
    )
    bucket_list_item = models.ForeignKey(
        'bucketlists.BucketListItem',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='calendar_events',
    )
    category = models.ForeignKey(
        'bucketlists.Category',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='calendar_events',
    )
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default='')
    start_datetime = models.DateTimeField(db_index=True)
    end_datetime = models.DateTimeField(null=True, blank=True)
    all_day = models.BooleanField(default=False)
    reminder_minutes_before = models.PositiveIntegerField(null=True, blank=True)
    is_completed = models.BooleanField(default=False)
    location = models.CharField(max_length=200, blank=True, default='')
    colour = models.CharField(max_length=20, default='#E9E2F7')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['start_datetime']
        indexes = [
            models.Index(fields=['user', 'start_datetime']),
        ]

    def __str__(self):
        return f'{self.title} ({self.start_datetime})'


class TravelPlan(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='travel_plans',
    )
    bucket_list_item = models.ForeignKey(
        'bucketlists.BucketListItem',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='travel_plans',
    )
    title = models.CharField(max_length=200)
    destination_name = models.CharField(max_length=200)
    country = models.CharField(max_length=120, blank=True, default='')
    city = models.CharField(max_length=120, blank=True, default='')
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)
    companions = models.CharField(max_length=255, blank=True, default='')
    estimated_budget = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    accommodation_details = models.TextField(blank=True, default='')
    travel_notes = models.TextField(blank=True, default='')
    cover_image = models.ImageField(upload_to='travel/', null=True, blank=True)
    cover_image_url = models.URLField(blank=True, default='')
    latitude = models.FloatField(null=True, blank=True)
    longitude = models.FloatField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-start_date', '-created_at']
        indexes = [
            models.Index(fields=['user', 'start_date']),
        ]

    def __str__(self):
        return self.title


class TravelDestination(models.Model):
    travel_plan = models.ForeignKey(
        TravelPlan,
        on_delete=models.CASCADE,
        related_name='destinations',
    )
    name = models.CharField(max_length=200)
    country = models.CharField(max_length=120, blank=True, default='')
    city = models.CharField(max_length=120, blank=True, default='')
    arrival_date = models.DateField(null=True, blank=True)
    departure_date = models.DateField(null=True, blank=True)
    notes = models.TextField(blank=True, default='')
    latitude = models.FloatField(null=True, blank=True)
    longitude = models.FloatField(null=True, blank=True)
    sort_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['sort_order', 'arrival_date']

    def __str__(self):
        return f'{self.name} ({self.travel_plan.title})'


class TravelActivity(models.Model):
    travel_plan = models.ForeignKey(
        TravelPlan,
        on_delete=models.CASCADE,
        related_name='activities',
    )
    destination = models.ForeignKey(
        TravelDestination,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='activities',
    )
    title = models.CharField(max_length=200)
    day_number = models.PositiveIntegerField(default=1)
    scheduled_time = models.CharField(max_length=50, blank=True, default='')
    location = models.CharField(max_length=200, blank=True, default='')
    notes = models.TextField(blank=True, default='')
    is_completed = models.BooleanField(default=False)
    estimated_cost = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['day_number', 'id']

    def __str__(self):
        return f'Day {self.day_number}: {self.title}'


class TravelPackingItem(models.Model):
    travel_plan = models.ForeignKey(
        TravelPlan,
        on_delete=models.CASCADE,
        related_name='packing_items',
    )
    item_name = models.CharField(max_length=160)
    category = models.CharField(max_length=80, default='Essentials')
    quantity = models.PositiveIntegerField(default=1)
    is_packed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['category', 'item_name']

    def __str__(self):
        return self.item_name


class TravelPhoto(models.Model):
    travel_plan = models.ForeignKey(
        TravelPlan,
        on_delete=models.CASCADE,
        related_name='photos',
    )
    image = models.ImageField(upload_to='travel/photos/', null=True, blank=True)
    image_url = models.URLField(blank=True, default='')
    caption = models.CharField(max_length=255, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
