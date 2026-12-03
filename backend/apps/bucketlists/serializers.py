from django.utils.text import slugify
from rest_framework import serializers

from apps.core.uploads import validate_image_file
from .models import Achievement, BucketList, BucketListItem, Category, Tag, UserAchievement


class CategorySerializer(serializers.ModelSerializer):
    dreams_count = serializers.SerializerMethodField()
    completed_count = serializers.SerializerMethodField()
    completion_percentage = serializers.SerializerMethodField()
    cover_display = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = [
            'id',
            'owner',
            'name',
            'slug',
            'description',
            'cover_image',
            'cover_image_url',
            'cover_display',
            'icon',
            'colour',
            'is_default',
            'is_visible',
            'dreams_count',
            'completed_count',
            'completion_percentage',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'owner', 'slug', 'is_default', 'created_at', 'updated_at']

    def get_cover_display(self, obj):
        if obj.cover_image:
            request = self.context.get('request')
            return request.build_absolute_uri(obj.cover_image.url) if request else obj.cover_image.url
        return obj.cover_image_url or ''

    def _user_items(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.items.filter(user=request.user, is_archived=False)
        return obj.items.none()

    def get_dreams_count(self, obj):
        return self._user_items(obj).count()

    def get_completed_count(self, obj):
        return self._user_items(obj).filter(status=BucketListItem.Status.COMPLETED).count()

    def get_completion_percentage(self, obj):
        total = self.get_dreams_count(obj)
        if not total:
            return 0
        return round((self.get_completed_count(obj) / total) * 100)

    def validate_cover_image(self, value):
        validate_image_file(value)
        return value

    def create(self, validated_data):
        request = self.context.get('request')
        name = validated_data['name']
        base_slug = slugify(name) or 'category'
        slug = base_slug
        counter = 1
        while Category.objects.filter(owner=request.user, slug=slug).exists():
            slug = f'{base_slug}-{counter}'
            counter += 1
        validated_data['slug'] = slug
        validated_data['owner'] = request.user
        validated_data['is_default'] = False
        return super().create(validated_data)


class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ['id', 'name']


class BucketListSerializer(serializers.ModelSerializer):
    items_count = serializers.SerializerMethodField()
    completed_count = serializers.SerializerMethodField()
    completion_percentage = serializers.SerializerMethodField()
    cover_display = serializers.SerializerMethodField()

    class Meta:
        model = BucketList
        fields = [
            'id',
            'title',
            'description',
            'cover_image',
            'cover_image_url',
            'cover_display',
            'is_default',
            'is_archived',
            'items_count',
            'completed_count',
            'completion_percentage',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'is_default', 'created_at', 'updated_at']

    def get_cover_display(self, obj):
        if obj.cover_image:
            request = self.context.get('request')
            return request.build_absolute_uri(obj.cover_image.url) if request else obj.cover_image.url
        return obj.cover_image_url or ''

    def get_items_count(self, obj):
        return obj.items.filter(is_archived=False).count()

    def get_completed_count(self, obj):
        return obj.items.filter(is_archived=False, status=BucketListItem.Status.COMPLETED).count()

    def get_completion_percentage(self, obj):
        total = self.get_items_count(obj)
        if not total:
            return 0
        return round((self.get_completed_count(obj) / total) * 100)

    def validate_cover_image(self, value):
        validate_image_file(value)
        return value


class BucketListItemSerializer(serializers.ModelSerializer):
    tags_list = serializers.ListField(
        child=serializers.CharField(max_length=50),
        required=False,
        write_only=True,
    )
    tags_detail = TagSerializer(source='tags', many=True, read_only=True)
    category_detail = CategorySerializer(source='category', read_only=True)
    bucket_list_title = serializers.CharField(source='bucket_list.title', read_only=True)
    cover_display = serializers.SerializerMethodField()

    class Meta:
        model = BucketListItem
        fields = [
            'id',
            'bucket_list',
            'bucket_list_title',
            'category',
            'category_detail',
            'title',
            'description',
            'cover_image',
            'cover_image_url',
            'cover_display',
            'status',
            'priority',
            'target_date',
            'location',
            'estimated_budget',
            'actual_expenditure',
            'personal_notes',
            'tags_list',
            'tags_detail',
            'is_favourite',
            'is_archived',
            'sort_order',
            'completion_date',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'completion_date', 'created_at', 'updated_at']

    def get_cover_display(self, obj):
        if obj.cover_image:
            request = self.context.get('request')
            return request.build_absolute_uri(obj.cover_image.url) if request else obj.cover_image.url
        return obj.cover_image_url or ''

    def validate_cover_image(self, value):
        validate_image_file(value)
        return value

    def validate_bucket_list(self, value):
        request = self.context.get('request')
        if request and value.user != request.user:
            raise serializers.ValidationError('You do not own this bucket list.')
        return value

    def _sync_tags(self, item, tags_list, user):
        if tags_list is None:
            return
        tag_objs = []
        for raw in tags_list:
            clean = raw.strip().lower()
            if clean:
                tag_obj, _ = Tag.objects.get_or_create(user=user, name=clean[:50])
                tag_objs.append(tag_obj)
        item.tags.set(tag_objs)

    def create(self, validated_data):
        tags_list = validated_data.pop('tags_list', None)
        user = self.context['request'].user
        validated_data['user'] = user
        item = super().create(validated_data)
        self._sync_tags(item, tags_list, user)
        return item

    def update(self, instance, validated_data):
        tags_list = validated_data.pop('tags_list', None)
        item = super().update(instance, validated_data)
        if tags_list is not None:
            self._sync_tags(item, tags_list, self.context['request'].user)
        return item


class AchievementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Achievement
        fields = ['id', 'code', 'title', 'description', 'icon', 'colour', 'threshold']


class UserAchievementSerializer(serializers.ModelSerializer):
    achievement = AchievementSerializer(read_only=True)

    class Meta:
        model = UserAchievement
        fields = ['id', 'achievement', 'unlocked_at']
