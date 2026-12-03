import csv
import random
from datetime import date, timedelta

from django.db.models import Count, Q
from django.db.models.functions import TruncMonth
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.memories.models import Memory
from apps.planner.models import TravelPlan
from .achievements import evaluate_user_achievements, get_achievement_progress
from .models import Achievement, BucketList, BucketListItem, Category, UserAchievement
from .serializers import (
    AchievementSerializer,
    BucketListItemSerializer,
    BucketListSerializer,
    CategorySerializer,
)

MOTIVATIONAL_QUOTES = [
    {'quote': 'Dream a little. Do a little. Remember it forever.', 'author': 'Little Bucket List'},
    {'quote': 'Twenty years from now you will be more disappointed by the things you didn’t do than by the ones you did.', 'author': 'Mark Twain'},
    {'quote': 'Enjoy the little things, for one day you may look back and realize they were the big things.', 'author': 'Robert Brault'},
    {'quote': 'Collect moments, not things.', 'author': 'Karen Salmansohn'},
    {'quote': 'The purpose of life is to live it, to taste experience to the utmost.', 'author': 'Eleanor Roosevelt'},
    {'quote': 'Small steps every day build the most extraordinary life.', 'author': 'Little Bucket List'},
    {'quote': 'Adventure may hurt you, but monotony will kill you.', 'author': 'Marcus Purvis'},
]


class CategoryViewSet(viewsets.ModelViewSet):
    serializer_class = CategorySerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    pagination_class = None

    def get_queryset(self):
        return Category.objects.filter(
            Q(owner__isnull=True, is_visible=True) | Q(owner=self.request.user)
        )

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        if instance.owner != request.user and not request.user.is_admin_role:
            return Response({'detail': 'You cannot modify default categories.'}, status=status.HTTP_403_FORBIDDEN)
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        if instance.owner != request.user and not request.user.is_admin_role:
            return Response({'detail': 'You cannot delete default categories.'}, status=status.HTTP_403_FORBIDDEN)
        return super().destroy(request, *args, **kwargs)


class BucketListViewSet(viewsets.ModelViewSet):
    serializer_class = BucketListSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    pagination_class = None

    def get_queryset(self):
        return BucketList.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class BucketListItemViewSet(viewsets.ModelViewSet):
    serializer_class = BucketListItemSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    search_fields = ['title', 'description', 'location', 'personal_notes']
    ordering_fields = ['created_at', 'target_date', 'priority', 'sort_order', 'title']
    ordering = ['sort_order', '-created_at']

    def get_queryset(self):
        qs = (
            BucketListItem.objects.filter(user=self.request.user)
            .select_related('category', 'bucket_list')
            .prefetch_related('tags')
        )
        params = self.request.query_params
        is_archived = params.get('is_archived')
        if is_archived is not None:
            qs = qs.filter(is_archived=is_archived.lower() in ('true', '1'))
        elif self.action == 'list':
            qs = qs.filter(is_archived=False)

        if params.get('status'):
            qs = qs.filter(status=params['status'])
        if params.get('category'):
            qs = qs.filter(category_id=params['category'])
        if params.get('priority'):
            qs = qs.filter(priority=params['priority'])
        if params.get('bucket_list'):
            qs = qs.filter(bucket_list_id=params['bucket_list'])
        if params.get('is_favourite') in ('true', '1'):
            qs = qs.filter(is_favourite=True)
        if params.get('target_date_from'):
            qs = qs.filter(target_date__gte=params['target_date_from'])
        if params.get('target_date_to'):
            qs = qs.filter(target_date__lte=params['target_date_to'])
        return qs

    def perform_create(self, serializer):
        bucket_list = serializer.validated_data.get('bucket_list')
        if not bucket_list:
            bucket_list, _ = BucketList.objects.get_or_create(
                user=self.request.user,
                is_default=True,
                defaults={'title': 'My Little Bucket List'},
            )
            serializer.save(user=self.request.user, bucket_list=bucket_list)
        else:
            serializer.save(user=self.request.user)
        evaluate_user_achievements(self.request.user)

    def perform_update(self, serializer):
        serializer.save()
        evaluate_user_achievements(self.request.user)

    @action(detail=True, methods=['post'])
    def duplicate(self, request, pk=None):
        item = self.get_object()
        new_item = BucketListItem.objects.create(
            bucket_list=item.bucket_list,
            user=request.user,
            category=item.category,
            title=f'{item.title} (Copy)'[:200],
            description=item.description,
            cover_image=item.cover_image,
            cover_image_url=item.cover_image_url,
            status=BucketListItem.Status.PENDING,
            priority=item.priority,
            target_date=item.target_date,
            location=item.location,
            estimated_budget=item.estimated_budget,
            personal_notes=item.personal_notes,
            is_favourite=item.is_favourite,
        )
        new_item.tags.set(item.tags.all())
        evaluate_user_achievements(request.user)
        return Response(self.get_serializer(new_item).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def archive(self, request, pk=None):
        item = self.get_object()
        item.is_archived = True
        item.save(update_fields=['is_archived', 'updated_at'])
        return Response(self.get_serializer(item).data)

    @action(detail=True, methods=['post'])
    def restore(self, request, pk=None):
        item = self.get_object()
        item.is_archived = False
        item.save(update_fields=['is_archived', 'updated_at'])
        return Response(self.get_serializer(item).data)

    @action(detail=True, methods=['post'])
    def toggle_favourite(self, request, pk=None):
        item = self.get_object()
        item.is_favourite = not item.is_favourite
        item.save(update_fields=['is_favourite', 'updated_at'])
        return Response(self.get_serializer(item).data)

    @action(detail=False, methods=['post'])
    def reorder(self, request):
        ordered_ids = request.data.get('ordered_ids', [])
        if not isinstance(ordered_ids, list):
            return Response({'detail': 'ordered_ids must be a list.'}, status=status.HTTP_400_BAD_REQUEST)
        user_items = {
            item.id: item
            for item in BucketListItem.objects.filter(user=request.user, id__in=ordered_ids)
        }
        to_update = []
        for idx, item_id in enumerate(ordered_ids):
            if item_id in user_items:
                user_items[item_id].sort_order = idx
                to_update.append(user_items[item_id])
        if to_update:
            BucketListItem.objects.bulk_update(to_update, ['sort_order'])
        return Response({'detail': 'Order updated.'})

    @action(detail=False, methods=['get'])
    def random_pending(self, request):
        pending = list(
            BucketListItem.objects.filter(
                user=request.user,
                is_archived=False,
                status=BucketListItem.Status.PENDING,
            )
        )
        if not pending:
            return Response({'detail': 'No pending dreams found.'}, status=status.HTTP_404_NOT_FOUND)
        picked = random.choice(pending)
        return Response(self.get_serializer(picked).data)

    @action(detail=False, methods=['get'])
    def export_csv(self, request):
        items = (
            BucketListItem.objects.filter(user=request.user, is_archived=False)
            .select_related('category', 'bucket_list')
            .order_by('sort_order', '-created_at')
        )
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="little-bucket-list.csv"'
        writer = csv.writer(response)
        writer.writerow([
            'Title',
            'Bucket List',
            'Category',
            'Status',
            'Priority',
            'Target Date',
            'Location',
            'Estimated Budget',
            'Actual Expenditure',
            'Notes',
            'Created At',
            'Completion Date',
        ])
        for item in items:
            writer.writerow([
                item.title,
                item.bucket_list.title if item.bucket_list else '',
                item.category.name if item.category else '',
                item.status,
                item.priority,
                item.target_date.isoformat() if item.target_date else '',
                item.location,
                item.estimated_budget if item.estimated_budget is not None else '',
                item.actual_expenditure if item.actual_expenditure is not None else '',
                item.personal_notes,
                item.created_at.strftime('%Y-%m-%d'),
                item.completion_date.strftime('%Y-%m-%d') if item.completion_date else '',
            ])
        return response


class DashboardStatsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        evaluate_user_achievements(user)

        items = BucketListItem.objects.filter(user=user, is_archived=False).select_related('category')
        total = items.count()
        completed = items.filter(status=BucketListItem.Status.COMPLETED).count()
        in_progress = items.filter(status=BucketListItem.Status.IN_PROGRESS).count()
        pending = items.filter(status=BucketListItem.Status.PENDING).count()
        completion_percentage = round((completed / total) * 100) if total else 0

        # Monthly progress for last 6 months
        six_months_ago = timezone.now() - timedelta(days=180)
        created_by_month = (
            items.filter(created_at__gte=six_months_ago)
            .annotate(month=TruncMonth('created_at'))
            .values('month')
            .annotate(count=Count('id'))
        )
        completed_by_month = (
            items.filter(status=BucketListItem.Status.COMPLETED, completion_date__gte=six_months_ago)
            .annotate(month=TruncMonth('completion_date'))
            .values('month')
            .annotate(count=Count('id'))
        )
        created_map = {entry['month'].strftime('%b %Y'): entry['count'] for entry in created_by_month if entry['month']}
        completed_map = {entry['month'].strftime('%b %Y'): entry['count'] for entry in completed_by_month if entry['month']}

        monthly_progress = []
        today = date.today().replace(day=1)
        for i in range(5, -1, -1):
            m_date = (today - timedelta(days=i * 28)).replace(day=1)
            label = m_date.strftime('%b %Y')
            if label not in [m['month'] for m in monthly_progress]:
                monthly_progress.append({
                    'month': m_date.strftime('%b'),
                    'full_month': label,
                    'added': created_map.get(label, 0),
                    'completed': completed_map.get(label, 0),
                })

        recently_added = BucketListItemSerializer(
            items.order_by('-created_at')[:5], many=True, context={'request': request}
        ).data

        upcoming_goals = BucketListItemSerializer(
            items.filter(
                target_date__gte=date.today(),
                status__in=[BucketListItem.Status.PENDING, BucketListItem.Status.IN_PROGRESS],
            ).order_by('target_date')[:5],
            many=True,
            context={'request': request},
        ).data

        fav_categories = (
            items.filter(category__isnull=False)
            .values('category__id', 'category__name', 'category__colour', 'category__icon')
            .annotate(count=Count('id'))
            .order_by('-count')[:4]
        )

        # Annual review
        current_year = date.today().year
        annual_completed = items.filter(
            status=BucketListItem.Status.COMPLETED,
            completion_date__year=current_year,
        )

        quote_index = date.today().toordinal() % len(MOTIVATIONAL_QUOTES)

        return Response({
            'total_dreams': total,
            'completed_dreams': completed,
            'in_progress_dreams': in_progress,
            'pending_dreams': pending,
            'completion_percentage': completion_percentage,
            'memories_count': Memory.objects.filter(user=user).count(),
            'travel_plans_count': TravelPlan.objects.filter(user=user).count(),
            'achievements_unlocked': UserAchievement.objects.filter(user=user).count(),
            'monthly_progress': monthly_progress,
            'recently_added': recently_added,
            'upcoming_goals': upcoming_goals,
            'favourite_categories': list(fav_categories),
            'daily_quote': MOTIVATIONAL_QUOTES[quote_index],
            'annual_review': {
                'year': current_year,
                'completed_count': annual_completed.count(),
                'items': BucketListItemSerializer(
                    annual_completed.order_by('-completion_date')[:6],
                    many=True,
                    context={'request': request},
                ).data,
            },
        })


class AchievementsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        evaluate_user_achievements(request.user)
        progress_map = get_achievement_progress(request.user)
        unlocked_map = {
            ua.achievement.code: ua.unlocked_at
            for ua in UserAchievement.objects.filter(user=request.user).select_related('achievement')
        }
        data = []
        for ach in Achievement.objects.all():
            current = progress_map.get(ach.code, 0)
            pct = min(100, round((current / ach.threshold) * 100)) if ach.threshold else 100
            data.append({
                **AchievementSerializer(ach).data,
                'is_unlocked': ach.code in unlocked_map,
                'unlocked_at': unlocked_map.get(ach.code),
                'progress_current': min(current, ach.threshold),
                'progress_target': ach.threshold,
                'progress_percentage': pct,
            })
        return Response(data)
