from rest_framework import serializers

from apps.bucketlists.serializers import CategorySerializer
from apps.core.uploads import validate_image_file
from .models import InspirationCollection, InspirationIdea, SavedIdea


class InspirationCollectionSerializer(serializers.ModelSerializer):
    ideas_count = serializers.SerializerMethodField()
    cover_display = serializers.SerializerMethodField()

    class Meta:
        model = InspirationCollection
        fields = [
            'id',
            'title',
            'slug',
            'description',
            'cover_image',
            'cover_image_url',
            'cover_display',
            'is_featured',
            'is_seasonal',
            'season_tag',
            'ideas_count',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def get_ideas_count(self, obj):
        return obj.ideas.count()

    def get_cover_display(self, obj):
        if obj.cover_image:
            request = self.context.get('request')
            return request.build_absolute_uri(obj.cover_image.url) if request else obj.cover_image.url
        return obj.cover_image_url or ''

    def validate_cover_image(self, value):
        validate_image_file(value)
        return value


class InspirationIdeaSerializer(serializers.ModelSerializer):
    category_detail = CategorySerializer(source='category', read_only=True)
    collection_title = serializers.CharField(source='collection.title', read_only=True)
    likes_count = serializers.IntegerField(read_only=True)
    is_liked = serializers.SerializerMethodField()
    is_saved = serializers.SerializerMethodField()
    cover_display = serializers.SerializerMethodField()

    class Meta:
        model = InspirationIdea
        fields = [
            'id',
            'title',
            'description',
            'category',
            'category_detail',
            'collection',
            'collection_title',
            'cover_image',
            'cover_image_url',
            'cover_display',
            'location',
            'estimated_budget',
            'is_featured',
            'is_trending',
            'is_editors_pick',
            'likes_count',
            'is_liked',
            'is_saved',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def get_cover_display(self, obj):
        if obj.cover_image:
            request = self.context.get('request')
            return request.build_absolute_uri(obj.cover_image.url) if request else obj.cover_image.url
        return obj.cover_image_url or ''

    def get_is_liked(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.liked_by.filter(id=request.user.id).exists()
        return False

    def get_is_saved(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return SavedIdea.objects.filter(user=request.user, idea=obj).exists()
        return False

    def validate_cover_image(self, value):
        validate_image_file(value)
        return value


class SavedIdeaSerializer(serializers.ModelSerializer):
    idea_detail = InspirationIdeaSerializer(source='idea', read_only=True)
    category_detail = CategorySerializer(source='category', read_only=True)

    class Meta:
        model = SavedIdea
        fields = [
            'id',
            'idea',
            'idea_detail',
            'custom_title',
            'custom_notes',
            'collection_name',
            'category',
            'category_detail',
            'location',
            'image_url',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']
