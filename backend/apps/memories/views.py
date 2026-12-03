from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from apps.bucketlists.achievements import evaluate_user_achievements
from apps.core.uploads import validate_image_file
from .models import Memory, MemoryPhoto
from .serializers import MemoryPhotoSerializer, MemorySerializer


class MemoryViewSet(viewsets.ModelViewSet):
    serializer_class = MemorySerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    search_fields = ['title', 'caption', 'description', 'reflection', 'location']
    ordering = ['-memory_date', '-created_at']

    def get_queryset(self):
        qs = Memory.objects.filter(user=self.request.user).select_related('bucket_list_item').prefetch_related('photos')
        params = self.request.query_params
        if params.get('is_favourite') in ('true', '1'):
            qs = qs.filter(is_favourite=True)
        if params.get('bucket_list_item'):
            qs = qs.filter(bucket_list_item_id=params['bucket_list_item'])
        return qs

    def perform_create(self, serializer):
        memory = serializer.save(user=self.request.user)
        # Handle uploaded files if sent in initial multipart create
        files = self.request.FILES.getlist('images')
        for idx, f in enumerate(files):
            validate_image_file(f)
            MemoryPhoto.objects.create(memory=memory, image=f, sort_order=idx)
        # Handle optional image_urls list
        image_urls = self.request.data.getlist('image_urls') if hasattr(self.request.data, 'getlist') else self.request.data.get('image_urls', [])
        if isinstance(image_urls, list):
            for idx, url in enumerate(image_urls):
                if url:
                    MemoryPhoto.objects.create(memory=memory, image_url=url, sort_order=idx)
        evaluate_user_achievements(self.request.user)

    @action(detail=True, methods=['post'], parser_classes=[MultiPartParser, FormParser, JSONParser])
    def upload_photos(self, request, pk=None):
        memory = self.get_object()
        created_photos = []
        files = request.FILES.getlist('images')
        for f in files:
            validate_image_file(f)
            photo = MemoryPhoto.objects.create(memory=memory, image=f)
            created_photos.append(photo)
        image_url = request.data.get('image_url')
        if image_url:
            photo = MemoryPhoto.objects.create(
                memory=memory,
                image_url=image_url,
                caption=request.data.get('caption', ''),
            )
            created_photos.append(photo)
        return Response(
            MemoryPhotoSerializer(created_photos, many=True, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=['delete'], url_path='photos/(?P<photo_id>[^/.]+)')
    def delete_photo(self, request, pk=None, photo_id=None):
        memory = self.get_object()
        photo = memory.photos.filter(id=photo_id).first()
        if not photo:
            return Response({'detail': 'Photo not found.'}, status=status.HTTP_404_NOT_FOUND)
        photo.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
