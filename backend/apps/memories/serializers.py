from rest_framework import serializers

from apps.core.uploads import validate_image_file
from .models import Memory, MemoryPhoto


class MemoryPhotoSerializer(serializers.ModelSerializer):
    image_display = serializers.SerializerMethodField()

    class Meta:
        model = MemoryPhoto
        fields = ['id', 'memory', 'image', 'image_url', 'image_display', 'caption', 'sort_order', 'created_at']
        read_only_fields = ['id', 'created_at']

    def get_image_display(self, obj):
        if obj.image:
            request = self.context.get('request')
            return request.build_absolute_uri(obj.image.url) if request else obj.image.url
        return obj.image_url or ''

    def validate_image(self, value):
        validate_image_file(value)
        return value


class MemorySerializer(serializers.ModelSerializer):
    photos = MemoryPhotoSerializer(many=True, read_only=True)
    bucket_list_item_title = serializers.CharField(source='bucket_list_item.title', read_only=True)

    class Meta:
        model = Memory
        fields = [
            'id',
            'bucket_list_item',
            'bucket_list_item_title',
            'title',
            'caption',
            'description',
            'reflection',
            'memory_date',
            'location',
            'mood',
            'is_favourite',
            'is_public',
            'photos',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def validate_bucket_list_item(self, value):
        request = self.context.get('request')
        if value and request and value.user != request.user:
            raise serializers.ValidationError('You do not own this bucket list item.')
        return value
