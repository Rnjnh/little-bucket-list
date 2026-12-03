import random
from django.utils.text import slugify
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from apps.bucketlists.achievements import evaluate_user_achievements
from apps.bucketlists.models import BucketList, BucketListItem
from apps.bucketlists.serializers import BucketListItemSerializer
from apps.core.permissions import IsAdminRole
from .models import InspirationCollection, InspirationIdea, SavedIdea
from .serializers import (
    InspirationCollectionSerializer,
    InspirationIdeaSerializer,
    SavedIdeaSerializer,
)


class InspirationCollectionViewSet(viewsets.ModelViewSet):
    serializer_class = InspirationCollectionSerializer
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    pagination_class = None

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.AllowAny()]
        return [IsAdminRole()]

    def get_queryset(self):
        qs = InspirationCollection.objects.all()
        if self.request.query_params.get('is_featured') in ('true', '1'):
            qs = qs.filter(is_featured=True)
        if self.request.query_params.get('is_seasonal') in ('true', '1'):
            qs = qs.filter(is_seasonal=True)
        return qs

    def perform_create(self, serializer):
        title = serializer.validated_data['title']
        slug = serializer.validated_data.get('slug') or slugify(title)
        serializer.save(slug=slug)


class InspirationIdeaViewSet(viewsets.ModelViewSet):
    serializer_class = InspirationIdeaSerializer
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    search_fields = ['title', 'description', 'location']

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'random_idea']:
            return [permissions.AllowAny()]
        if self.action in ['like', 'save_to_bucket_list']:
            return [permissions.IsAuthenticated()]
        return [IsAdminRole()]

    def get_queryset(self):
        qs = InspirationIdea.objects.select_related('category', 'collection').prefetch_related('liked_by')
        params = self.request.query_params
        if params.get('category'):
            qs = qs.filter(category_id=params['category'])
        if params.get('collection'):
            qs = qs.filter(collection_id=params['collection'])
        if params.get('is_featured') in ('true', '1'):
            qs = qs.filter(is_featured=True)
        if params.get('is_trending') in ('true', '1'):
            qs = qs.filter(is_trending=True)
        if params.get('is_editors_pick') in ('true', '1'):
            qs = qs.filter(is_editors_pick=True)
        if params.get('season'):
            qs = qs.filter(collection__season_tag__iexact=params['season'])
        return qs

    @action(detail=False, methods=['get'])
    def random_idea(self, request):
        ideas = list(self.get_queryset())
        if not ideas:
            return Response({'detail': 'No ideas available.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(self.get_serializer(random.choice(ideas)).data)

    @action(detail=True, methods=['post'])
    def like(self, request, pk=None):
        idea = self.get_object()
        if idea.liked_by.filter(id=request.user.id).exists():
            idea.liked_by.remove(request.user)
            liked = False
        else:
            idea.liked_by.add(request.user)
            liked = True
        return Response({'liked': liked, 'likes_count': idea.likes_count})

    @action(detail=True, methods=['post'])
    def save_to_bucket_list(self, request, pk=None):
        idea = self.get_object()
        bucket_list_id = request.data.get('bucket_list')
        if bucket_list_id:
            bucket_list = BucketList.objects.filter(id=bucket_list_id, user=request.user).first()
        else:
            bucket_list = BucketList.objects.filter(user=request.user, is_default=True).first()
        if not bucket_list:
            bucket_list, _ = BucketList.objects.get_or_create(
                user=request.user,
                is_default=True,
                defaults={'title': 'My Little Bucket List'},
            )
        item = BucketListItem.objects.create(
            bucket_list=bucket_list,
            user=request.user,
            category=idea.category,
            title=idea.title,
            description=idea.description,
            cover_image_url=idea.cover_image_url,
            location=idea.location,
            estimated_budget=idea.estimated_budget,
        )
        evaluate_user_achievements(request.user)
        return Response(
            BucketListItemSerializer(item, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )


class SavedIdeaViewSet(viewsets.ModelViewSet):
    serializer_class = SavedIdeaSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        qs = SavedIdea.objects.filter(user=self.request.user).select_related('idea', 'category')
        collection_name = self.request.query_params.get('collection_name')
        if collection_name:
            qs = qs.filter(collection_name=collection_name)
        return qs

    def perform_create(self, serializer):
        idea = serializer.validated_data.get('idea')
        if idea:
            existing = SavedIdea.objects.filter(user=self.request.user, idea=idea).first()
            if existing:
                return existing
        serializer.save(user=self.request.user)

    def create(self, request, *args, **kwargs):
        idea_id = request.data.get('idea')
        if idea_id:
            existing = SavedIdea.objects.filter(user=request.user, idea_id=idea_id).first()
            if existing:
                return Response(self.get_serializer(existing).data, status=status.HTTP_200_OK)
        return super().create(request, *args, **kwargs)

    @action(detail=True, methods=['post'])
    def move_to_bucket_list(self, request, pk=None):
        saved = self.get_object()
        bucket_list_id = request.data.get('bucket_list')
        if bucket_list_id:
            bucket_list = BucketList.objects.filter(id=bucket_list_id, user=request.user).first()
        else:
            bucket_list = BucketList.objects.filter(user=request.user, is_default=True).first()
        if not bucket_list:
            bucket_list, _ = BucketList.objects.get_or_create(
                user=request.user,
                is_default=True,
                defaults={'title': 'My Little Bucket List'},
            )

        if saved.idea:
            item = BucketListItem.objects.create(
                bucket_list=bucket_list,
                user=request.user,
                category=saved.idea.category,
                title=saved.idea.title,
                description=saved.idea.description,
                cover_image_url=saved.idea.cover_image_url,
                location=saved.idea.location,
                estimated_budget=saved.idea.estimated_budget,
            )
        else:
            item = BucketListItem.objects.create(
                bucket_list=bucket_list,
                user=request.user,
                category=saved.category,
                title=saved.custom_title or 'Saved Dream',
                description=saved.custom_notes,
                cover_image_url=saved.image_url,
                location=saved.location,
            )
        saved.delete()
        evaluate_user_achievements(request.user)
        return Response(BucketListItemSerializer(item, context={'request': request}).data, status=status.HTTP_201_CREATED)
