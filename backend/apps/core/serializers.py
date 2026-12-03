from django.contrib.auth import get_user_model
from rest_framework import serializers

from apps.bucketlists.models import BucketListItem, Category
from apps.social.models import ReportedContent, SharedList
from .models import (
    AdminAuditLog,
    FAQItem,
    NewsletterSubscriber,
    SiteAnnouncement,
    SiteConfig,
    Testimonial,
)

User = get_user_model()


class NewsletterSubscriberSerializer(serializers.ModelSerializer):
    class Meta:
        model = NewsletterSubscriber
        fields = ['id', 'email', 'is_active', 'created_at']
        read_only_fields = ['id', 'is_active', 'created_at']


class FAQItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = FAQItem
        fields = ['id', 'question', 'answer', 'sort_order', 'is_published', 'created_at']


class TestimonialSerializer(serializers.ModelSerializer):
    class Meta:
        model = Testimonial
        fields = ['id', 'author_name', 'author_role', 'quote', 'avatar_url', 'rating', 'is_published', 'created_at']


class SiteAnnouncementSerializer(serializers.ModelSerializer):
    class Meta:
        model = SiteAnnouncement
        fields = ['id', 'title', 'message', 'is_active', 'created_at']


class SiteConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = SiteConfig
        fields = ['id', 'key', 'value', 'updated_at']


class AdminAuditLogSerializer(serializers.ModelSerializer):
    admin_email = serializers.CharField(source='admin_user.email', read_only=True)

    class Meta:
        model = AdminAuditLog
        fields = ['id', 'admin_email', 'action', 'target_type', 'target_id', 'details', 'created_at']


class AdminUserSerializer(serializers.ModelSerializer):
    display_name = serializers.CharField(source='profile.display_name', read_only=True)
    dreams_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id',
            'email',
            'username',
            'display_name',
            'role',
            'is_active',
            'is_email_verified',
            'dreams_count',
            'created_at',
        ]
        read_only_fields = ['id', 'email', 'created_at']

    def get_dreams_count(self, obj):
        return BucketListItem.objects.filter(user=obj, is_archived=False).count()


class AdminReportedContentSerializer(serializers.ModelSerializer):
    reporter_email = serializers.CharField(source='reporter.email', read_only=True)
    shared_list_title = serializers.CharField(source='shared_list.bucket_list.title', read_only=True)
    memory_title = serializers.CharField(source='memory.title', read_only=True)

    class Meta:
        model = ReportedContent
        fields = [
            'id',
            'reporter_email',
            'shared_list',
            'shared_list_title',
            'memory',
            'memory_title',
            'reason',
            'status',
            'admin_notes',
            'created_at',
        ]
