from datetime import date, timedelta

from django.contrib.auth import get_user_model
from django.shortcuts import get_object_or_404
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.bucketlists.models import BucketListItem
from apps.memories.models import Memory
from apps.memories.serializers import MemorySerializer
from .models import Notification, ReportedContent, SharedList
from .serializers import NotificationSerializer, ReportedContentSerializer, SharedListSerializer

User = get_user_model()


class SharedListViewSet(viewsets.ModelViewSet):
    serializer_class = SharedListSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return SharedList.objects.filter(user=self.request.user).select_related('bucket_list')

    def create(self, request, *args, **kwargs):
        bucket_list_id = request.data.get('bucket_list')
        existing = SharedList.objects.filter(user=request.user, bucket_list_id=bucket_list_id).first()
        if existing:
            serializer = self.get_serializer(existing, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            return Response(serializer.data)
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class PublicSharedListView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, share_token):
        shared = get_object_or_404(
            SharedList.objects.select_related('bucket_list', 'user__profile'),
            share_token=share_token,
        )
        if shared.visibility == SharedList.Visibility.PRIVATE:
            return Response({'detail': 'This bucket list is private.'}, status=status.HTTP_403_FORBIDDEN)

        shared.views_count += 1
        shared.save(update_fields=['views_count'])

        items_qs = (
            shared.bucket_list.items.filter(is_archived=False)
            .select_related('category')
            .order_by('sort_order', '-created_at')
        )
        items_data = []
        for item in items_qs:
            entry = {
                'id': item.id,
                'title': item.title,
                'description': item.description,
                'category_name': item.category.name if item.category else None,
                'category_colour': item.category.colour if item.category else '#F6DCE5',
                'status': item.status,
                'priority': item.priority,
                'target_date': item.target_date,
                'location': item.location,
                'cover_display': request.build_absolute_uri(item.cover_image.url) if item.cover_image else item.cover_image_url,
                'completion_date': item.completion_date,
            }
            if shared.show_budget:
                entry['estimated_budget'] = item.estimated_budget
            if shared.show_notes:
                entry['personal_notes'] = item.personal_notes
            items_data.append(entry)

        memories_data = []
        if shared.show_memories:
            item_ids = [i.id for i in items_qs]
            memories = Memory.objects.filter(bucket_list_item_id__in=item_ids, is_public=True).prefetch_related('photos')
            memories_data = MemorySerializer(memories, many=True, context={'request': request}).data

        profile = getattr(shared.user, 'profile', None)
        return Response({
            'title': shared.title_override or shared.bucket_list.title,
            'description': shared.bucket_list.description,
            'visibility': shared.visibility,
            'views_count': shared.views_count,
            'owner': {
                'username': shared.user.username,
                'display_name': (profile.display_name if profile else '') or shared.user.username,
                'avatar_display': (
                    request.build_absolute_uri(profile.avatar.url)
                    if profile and profile.avatar
                    else (profile.avatar_url if profile else '')
                ),
            },
            'items': items_data,
            'memories': memories_data,
        })


class PublicProfileView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, username):
        user = get_object_or_404(User.objects.select_related('profile'), username__iexact=username, is_active=True)
        profile = getattr(user, 'profile', None)
        if not profile or not profile.is_public_profile:
            return Response({'detail': 'This profile is private.'}, status=status.HTTP_403_FORBIDDEN)

        public_lists = SharedList.objects.filter(
            user=user,
            visibility=SharedList.Visibility.PUBLIC,
        ).select_related('bucket_list')

        public_memories = Memory.objects.filter(user=user, is_public=True).prefetch_related('photos')[:12]
        completed_count = BucketListItem.objects.filter(
            user=user, is_archived=False, status=BucketListItem.Status.COMPLETED
        ).count()

        return Response({
            'username': user.username,
            'display_name': profile.display_name or user.username,
            'bio': profile.bio,
            'location': profile.location,
            'interests': profile.interests,
            'joined_at': user.created_at,
            'completed_dreams_count': completed_count,
            'avatar_display': (
                request.build_absolute_uri(profile.avatar.url)
                if profile.avatar
                else profile.avatar_url
            ),
            'shared_lists': SharedListSerializer(public_lists, many=True, context={'request': request}).data,
            'memories': MemorySerializer(public_memories, many=True, context={'request': request}).data,
        })


class NotificationViewSet(viewsets.ModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user)

    @action(detail=False, methods=['get'])
    def unread_count(self, request):
        count = self.get_queryset().filter(is_read=False).count()
        return Response({'unread_count': count})

    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        notif = self.get_object()
        notif.is_read = True
        notif.save(update_fields=['is_read'])
        return Response(self.get_serializer(notif).data)

    @action(detail=False, methods=['post'])
    def mark_all_read(self, request):
        self.get_queryset().filter(is_read=False).update(is_read=True)
        return Response({'detail': 'All notifications marked as read.'})

    @action(detail=False, methods=['post'])
    def sync_reminders(self, request):
        today = date.today()
        soon = today + timedelta(days=7)
        upcoming = BucketListItem.objects.filter(
            user=request.user,
            is_archived=False,
            status__in=[BucketListItem.Status.PENDING, BucketListItem.Status.IN_PROGRESS],
            target_date__range=[today, soon],
        )
        created = 0
        for item in upcoming:
            title = f'Upcoming Dream: {item.title}'
            if not Notification.objects.filter(
                user=request.user,
                notification_type=Notification.Type.UPCOMING_DATE,
                title=title,
                created_at__date=today,
            ).exists():
                Notification.objects.create(
                    user=request.user,
                    notification_type=Notification.Type.UPCOMING_DATE,
                    title=title,
                    message=f'Target date is {item.target_date.strftime("%b %d, %Y")}.',
                    link='/app/planner',
                )
                created += 1
        return Response({'created': created})


class ReportContentView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = ReportedContentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        reporter = request.user if request.user.is_authenticated else None
        serializer.save(reporter=reporter)
        return Response({'detail': 'Thank you. Your report has been submitted for review.'}, status=status.HTTP_201_CREATED)
