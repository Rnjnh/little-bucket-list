from rest_framework import serializers

from .models import Notification, ReportedContent, SharedList


class SharedListSerializer(serializers.ModelSerializer):
    bucket_list_title = serializers.CharField(source='bucket_list.title', read_only=True)
    items_count = serializers.SerializerMethodField()
    completed_count = serializers.SerializerMethodField()

    class Meta:
        model = SharedList
        fields = [
            'id',
            'bucket_list',
            'bucket_list_title',
            'share_token',
            'visibility',
            'title_override',
            'show_budget',
            'show_notes',
            'show_memories',
            'views_count',
            'items_count',
            'completed_count',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'share_token', 'views_count', 'created_at', 'updated_at']

    def get_items_count(self, obj):
        return obj.bucket_list.items.filter(is_archived=False).count()

    def get_completed_count(self, obj):
        return obj.bucket_list.items.filter(is_archived=False, status='completed').count()

    def validate_bucket_list(self, value):
        request = self.context.get('request')
        if request and value.user != request.user:
            raise serializers.ValidationError('You do not own this bucket list.')
        return value


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'notification_type', 'title', 'message', 'link', 'is_read', 'created_at']
        read_only_fields = ['id', 'notification_type', 'title', 'message', 'link', 'created_at']


class ReportedContentSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReportedContent
        fields = ['id', 'shared_list', 'memory', 'reason', 'status', 'admin_notes', 'created_at']
        read_only_fields = ['id', 'status', 'admin_notes', 'created_at']
