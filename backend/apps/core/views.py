from datetime import date, timedelta

from django.contrib.auth import get_user_model
from django.db.models import Count, Q
from django.db.models.functions import TruncMonth
from django.utils import timezone
from django.utils.text import slugify
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.bucketlists.models import BucketListItem, Category
from apps.bucketlists.serializers import BucketListItemSerializer, CategorySerializer
from apps.inspiration.models import InspirationIdea
from apps.inspiration.serializers import InspirationIdeaSerializer
from apps.memories.models import Memory
from apps.memories.serializers import MemorySerializer
from apps.planner.models import TravelPlan
from apps.planner.serializers import TravelPlanSerializer
from apps.social.models import ReportedContent, SharedList
from apps.social.serializers import SharedListSerializer
from .models import (
    AdminAuditLog,
    FAQItem,
    NewsletterSubscriber,
    SiteAnnouncement,
    SiteConfig,
    Testimonial,
)
from .permissions import IsAdminRole
from .serializers import (
    AdminAuditLogSerializer,
    AdminReportedContentSerializer,
    AdminUserSerializer,
    FAQItemSerializer,
    NewsletterSubscriberSerializer,
    SiteAnnouncementSerializer,
    SiteConfigSerializer,
    TestimonialSerializer,
)

User = get_user_model()


def log_admin_action(admin_user, action_name, target_type, target_id='', details=None):
    AdminAuditLog.objects.create(
        admin_user=admin_user,
        action=action_name,
        target_type=target_type,
        target_id=str(target_id),
        details=details or {},
    )


class LandingContentView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        faqs = FAQItem.objects.filter(is_published=True)
        testimonials = Testimonial.objects.filter(is_published=True)
        announcements = SiteAnnouncement.objects.filter(is_active=True)
        categories = Category.objects.filter(owner__isnull=True, is_visible=True)[:12]
        featured_ideas = InspirationIdea.objects.filter(is_featured=True).select_related('category')[:6]
        return Response({
            'faqs': FAQItemSerializer(faqs, many=True).data,
            'testimonials': TestimonialSerializer(testimonials, many=True).data,
            'announcements': SiteAnnouncementSerializer(announcements, many=True).data,
            'categories': CategorySerializer(categories, many=True, context={'request': request}).data,
            'featured_ideas': InspirationIdeaSerializer(featured_ideas, many=True, context={'request': request}).data,
        })


class NewsletterSubscribeView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = (request.data.get('email') or '').lower().strip()
        if not email:
            return Response({'email': ['Please enter a valid email address.']}, status=status.HTTP_400_BAD_REQUEST)
        sub, created = NewsletterSubscriber.objects.get_or_create(email=email, defaults={'is_active': True})
        if not created and not sub.is_active:
            sub.is_active = True
            sub.save(update_fields=['is_active'])
        return Response(
            {'detail': 'Subscribed to Little Bucket List updates!', 'subscriber': NewsletterSubscriberSerializer(sub).data},
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class GlobalSearchView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        q = (request.query_params.get('q') or '').strip()
        if not q:
            return Response({
                'items': [],
                'categories': [],
                'memories': [],
                'travel_plans': [],
                'inspiration_ideas': [],
            })

        items = BucketListItem.objects.filter(
            user=request.user,
            is_archived=False,
        ).filter(
            Q(title__icontains=q) | Q(description__icontains=q) | Q(location__icontains=q)
        ).select_related('category')[:10]

        categories = Category.objects.filter(
            Q(owner__isnull=True, is_visible=True) | Q(owner=request.user)
        ).filter(Q(name__icontains=q) | Q(description__icontains=q))[:10]

        memories = Memory.objects.filter(user=request.user).filter(
            Q(title__icontains=q) | Q(caption__icontains=q) | Q(location__icontains=q)
        ).prefetch_related('photos')[:10]

        travel_plans = TravelPlan.objects.filter(user=request.user).filter(
            Q(title__icontains=q) | Q(destination_name__icontains=q) | Q(country__icontains=q) | Q(city__icontains=q)
        )[:10]

        ideas = InspirationIdea.objects.filter(
            Q(title__icontains=q) | Q(description__icontains=q) | Q(location__icontains=q)
        ).select_related('category')[:10]

        return Response({
            'items': BucketListItemSerializer(items, many=True, context={'request': request}).data,
            'categories': CategorySerializer(categories, many=True, context={'request': request}).data,
            'memories': MemorySerializer(memories, many=True, context={'request': request}).data,
            'travel_plans': TravelPlanSerializer(travel_plans, many=True, context={'request': request}).data,
            'inspiration_ideas': InspirationIdeaSerializer(ideas, many=True, context={'request': request}).data,
        })


class AdminOverviewView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        total_users = User.objects.count()
        active_users = User.objects.filter(is_active=True).count()
        total_dreams = BucketListItem.objects.filter(is_archived=False).count()
        completed_dreams = BucketListItem.objects.filter(is_archived=False, status=BucketListItem.Status.COMPLETED).count()
        total_memories = Memory.objects.count()

        popular_categories = list(
            BucketListItem.objects.filter(is_archived=False, category__isnull=False)
            .values('category__id', 'category__name', 'category__colour')
            .annotate(count=Count('id'))
            .order_by('-count')[:6]
        )

        recent_registrations = AdminUserSerializer(
            User.objects.select_related('profile').order_by('-created_at')[:8],
            many=True,
        ).data

        six_months_ago = timezone.now() - timedelta(days=180)
        users_by_month = (
            User.objects.filter(created_at__gte=six_months_ago)
            .annotate(month=TruncMonth('created_at'))
            .values('month')
            .annotate(count=Count('id'))
        )
        dreams_by_month = (
            BucketListItem.objects.filter(created_at__gte=six_months_ago)
            .annotate(month=TruncMonth('created_at'))
            .values('month')
            .annotate(count=Count('id'))
        )
        u_map = {e['month'].strftime('%b %Y'): e['count'] for e in users_by_month if e['month']}
        d_map = {e['month'].strftime('%b %Y'): e['count'] for e in dreams_by_month if e['month']}

        activity_chart = []
        today = date.today().replace(day=1)
        for i in range(5, -1, -1):
            m_date = (today - timedelta(days=i * 28)).replace(day=1)
            label = m_date.strftime('%b %Y')
            if label not in [a['full_month'] for a in activity_chart]:
                activity_chart.append({
                    'month': m_date.strftime('%b'),
                    'full_month': label,
                    'users': u_map.get(label, 0),
                    'dreams': d_map.get(label, 0),
                })

        return Response({
            'total_users': total_users,
            'active_users': active_users,
            'total_dreams': total_dreams,
            'completed_dreams': completed_dreams,
            'completion_rate': round((completed_dreams / total_dreams) * 100) if total_dreams else 0,
            'total_memories': total_memories,
            'popular_categories': popular_categories,
            'recent_registrations': recent_registrations,
            'activity_chart': activity_chart,
        })


class AdminUserViewSet(viewsets.ModelViewSet):
    serializer_class = AdminUserSerializer
    permission_classes = [IsAdminRole]
    search_fields = ['email', 'username', 'profile__display_name']
    pagination_class = None

    def get_queryset(self):
        qs = User.objects.select_related('profile').order_by('-created_at')
        role = self.request.query_params.get('role')
        if role:
            qs = qs.filter(role=role)
        is_active = self.request.query_params.get('is_active')
        if is_active in ('true', 'false'):
            qs = qs.filter(is_active=(is_active == 'true'))
        return qs

    def perform_update(self, serializer):
        user = serializer.save()
        log_admin_action(
            self.request.user,
            'UPDATE_USER',
            'User',
            user.id,
            {'role': user.role, 'is_active': user.is_active},
        )

    def perform_destroy(self, instance):
        if instance == self.request.user:
            raise ValidationError('Cannot delete your own admin account.')
        uid = instance.id
        email = instance.email
        instance.delete()
        log_admin_action(self.request.user, 'DELETE_USER', 'User', uid, {'email': email})


class AdminCategoryViewSet(viewsets.ModelViewSet):
    serializer_class = CategorySerializer
    permission_classes = [IsAdminRole]
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    pagination_class = None

    def get_queryset(self):
        return Category.objects.filter(owner__isnull=True).order_by('name')

    def perform_create(self, serializer):
        name = serializer.validated_data['name']
        slug = slugify(name) or 'category'
        cat = Category.objects.create(
            owner=None,
            name=name,
            slug=slug,
            description=serializer.validated_data.get('description', ''),
            cover_image=serializer.validated_data.get('cover_image'),
            cover_image_url=serializer.validated_data.get('cover_image_url', ''),
            icon=serializer.validated_data.get('icon', 'Sparkles'),
            colour=serializer.validated_data.get('colour', '#F6DCE5'),
            is_default=True,
            is_visible=serializer.validated_data.get('is_visible', True),
        )
        log_admin_action(self.request.user, 'CREATE_CATEGORY', 'Category', cat.id, {'name': cat.name})

    def perform_update(self, serializer):
        cat = serializer.save()
        log_admin_action(self.request.user, 'UPDATE_CATEGORY', 'Category', cat.id, {'name': cat.name})

    def perform_destroy(self, instance):
        cid = instance.id
        cname = instance.name
        instance.delete()
        log_admin_action(self.request.user, 'DELETE_CATEGORY', 'Category', cid, {'name': cname})


class AdminModerationView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        public_lists = SharedList.objects.filter(
            visibility__in=[SharedList.Visibility.PUBLIC, SharedList.Visibility.UNLISTED]
        ).select_related('bucket_list', 'user')
        reports = ReportedContent.objects.select_related('reporter', 'shared_list__bucket_list', 'memory')
        return Response({
            'public_lists': SharedListSerializer(public_lists, many=True).data,
            'reports': AdminReportedContentSerializer(reports, many=True).data,
        })

    def patch(self, request):
        report_id = request.data.get('report_id')
        share_id = request.data.get('share_id')
        if report_id:
            report = ReportedContent.objects.filter(id=report_id).first()
            if not report:
                return Response({'detail': 'Report not found.'}, status=status.HTTP_404_NOT_FOUND)
            new_status = request.data.get('status', report.status)
            report.status = new_status
            report.admin_notes = request.data.get('admin_notes', report.admin_notes)
            report.save()
            if new_status == ReportedContent.Status.REMOVED and report.shared_list:
                report.shared_list.visibility = SharedList.Visibility.PRIVATE
                report.shared_list.save(update_fields=['visibility'])
            log_admin_action(request.user, 'MODERATE_REPORT', 'ReportedContent', report.id, {'status': new_status})
            return Response(AdminReportedContentSerializer(report).data)

        if share_id:
            shared = SharedList.objects.filter(id=share_id).first()
            if not shared:
                return Response({'detail': 'Shared list not found.'}, status=status.HTTP_404_NOT_FOUND)
            shared.visibility = request.data.get('visibility', SharedList.Visibility.PRIVATE)
            shared.save(update_fields=['visibility'])
            log_admin_action(request.user, 'MODERATE_SHARED_LIST', 'SharedList', shared.id, {'visibility': shared.visibility})
            return Response(SharedListSerializer(shared).data)

        return Response({'detail': 'report_id or share_id is required.'}, status=status.HTTP_400_BAD_REQUEST)


class AdminFAQViewSet(viewsets.ModelViewSet):
    serializer_class = FAQItemSerializer
    permission_classes = [IsAdminRole]
    pagination_class = None
    queryset = FAQItem.objects.all()


class AdminTestimonialViewSet(viewsets.ModelViewSet):
    serializer_class = TestimonialSerializer
    permission_classes = [IsAdminRole]
    pagination_class = None
    queryset = Testimonial.objects.all()


class AdminAnnouncementViewSet(viewsets.ModelViewSet):
    serializer_class = SiteAnnouncementSerializer
    permission_classes = [IsAdminRole]
    pagination_class = None
    queryset = SiteAnnouncement.objects.all()


class AdminAuditLogView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        logs = AdminAuditLog.objects.select_related('admin_user')[:50]
        return Response(AdminAuditLogSerializer(logs, many=True).data)
