from rest_framework import serializers

from apps.bucketlists.serializers import CategorySerializer
from apps.core.uploads import validate_image_file
from .models import (
    CalendarEvent,
    TravelActivity,
    TravelDestination,
    TravelPackingItem,
    TravelPhoto,
    TravelPlan,
)


class CalendarEventSerializer(serializers.ModelSerializer):
    category_detail = CategorySerializer(source='category', read_only=True)
    bucket_list_item_title = serializers.CharField(source='bucket_list_item.title', read_only=True)

    class Meta:
        model = CalendarEvent
        fields = [
            'id',
            'bucket_list_item',
            'bucket_list_item_title',
            'category',
            'category_detail',
            'title',
            'description',
            'start_datetime',
            'end_datetime',
            'all_day',
            'reminder_minutes_before',
            'is_completed',
            'location',
            'colour',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def validate_bucket_list_item(self, value):
        request = self.context.get('request')
        if value and request and value.user != request.user:
            raise serializers.ValidationError('You do not own this bucket list item.')
        return value


class TravelDestinationSerializer(serializers.ModelSerializer):
    class Meta:
        model = TravelDestination
        fields = [
            'id',
            'travel_plan',
            'name',
            'country',
            'city',
            'arrival_date',
            'departure_date',
            'notes',
            'latitude',
            'longitude',
            'sort_order',
        ]

    def validate_travel_plan(self, value):
        request = self.context.get('request')
        if request and value.user != request.user:
            raise serializers.ValidationError('You do not own this travel plan.')
        return value


class TravelActivitySerializer(serializers.ModelSerializer):
    class Meta:
        model = TravelActivity
        fields = [
            'id',
            'travel_plan',
            'destination',
            'title',
            'day_number',
            'scheduled_time',
            'location',
            'notes',
            'is_completed',
            'estimated_cost',
        ]

    def validate_travel_plan(self, value):
        request = self.context.get('request')
        if request and value.user != request.user:
            raise serializers.ValidationError('You do not own this travel plan.')
        return value


class TravelPackingItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = TravelPackingItem
        fields = ['id', 'travel_plan', 'item_name', 'category', 'quantity', 'is_packed']

    def validate_travel_plan(self, value):
        request = self.context.get('request')
        if request and value.user != request.user:
            raise serializers.ValidationError('You do not own this travel plan.')
        return value


class TravelPhotoSerializer(serializers.ModelSerializer):
    image_display = serializers.SerializerMethodField()

    class Meta:
        model = TravelPhoto
        fields = ['id', 'travel_plan', 'image', 'image_url', 'image_display', 'caption', 'created_at']
        read_only_fields = ['id', 'created_at']

    def get_image_display(self, obj):
        if obj.image:
            request = self.context.get('request')
            return request.build_absolute_uri(obj.image.url) if request else obj.image.url
        return obj.image_url or ''

    def validate_image(self, value):
        validate_image_file(value)
        return value

    def validate_travel_plan(self, value):
        request = self.context.get('request')
        if request and value.user != request.user:
            raise serializers.ValidationError('You do not own this travel plan.')
        return value


class TravelPlanSerializer(serializers.ModelSerializer):
    destinations = TravelDestinationSerializer(many=True, read_only=True)
    activities = TravelActivitySerializer(many=True, read_only=True)
    packing_items = TravelPackingItemSerializer(many=True, read_only=True)
    photos = TravelPhotoSerializer(many=True, read_only=True)
    cover_display = serializers.SerializerMethodField()

    class Meta:
        model = TravelPlan
        fields = [
            'id',
            'bucket_list_item',
            'title',
            'destination_name',
            'country',
            'city',
            'start_date',
            'end_date',
            'companions',
            'estimated_budget',
            'accommodation_details',
            'travel_notes',
            'cover_image',
            'cover_image_url',
            'cover_display',
            'latitude',
            'longitude',
            'destinations',
            'activities',
            'packing_items',
            'photos',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_cover_display(self, obj):
        if obj.cover_image:
            request = self.context.get('request')
            return request.build_absolute_uri(obj.cover_image.url) if request else obj.cover_image.url
        return obj.cover_image_url or ''

    def validate_cover_image(self, value):
        validate_image_file(value)
        return value
