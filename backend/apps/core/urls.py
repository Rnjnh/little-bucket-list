from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AdminAnnouncementViewSet,
    AdminAuditLogView,
    AdminCategoryViewSet,
    AdminFAQViewSet,
    AdminModerationView,
    AdminOverviewView,
    AdminTestimonialViewSet,
    AdminUserViewSet,
    GlobalSearchView,
    LandingContentView,
    NewsletterSubscribeView,
)

admin_router = DefaultRouter()
admin_router.register('users', AdminUserViewSet, basename='admin-user')
admin_router.register('categories', AdminCategoryViewSet, basename='admin-category')
admin_router.register('faqs', AdminFAQViewSet, basename='admin-faq')
admin_router.register('testimonials', AdminTestimonialViewSet, basename='admin-testimonial')
admin_router.register('announcements', AdminAnnouncementViewSet, basename='admin-announcement')

urlpatterns = [
    path('landing/', LandingContentView.as_view(), name='landing-content'),
    path('newsletter/', NewsletterSubscribeView.as_view(), name='newsletter-subscribe'),
    path('search/', GlobalSearchView.as_view(), name='global-search'),
    path('admin/overview/', AdminOverviewView.as_view(), name='admin-overview'),
    path('admin/moderation/', AdminModerationView.as_view(), name='admin-moderation'),
    path('admin/audit-logs/', AdminAuditLogView.as_view(), name='admin-audit-logs'),
    path('admin/', include(admin_router.urls)),
]
