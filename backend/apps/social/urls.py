from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    NotificationViewSet,
    PublicProfileView,
    PublicSharedListView,
    ReportContentView,
    SharedListViewSet,
)

router = DefaultRouter()
router.register('shares', SharedListViewSet, basename='shared-list')
router.register('notifications', NotificationViewSet, basename='notification')

urlpatterns = [
    path('public/list/<uuid:share_token>/', PublicSharedListView.as_view(), name='public-shared-list'),
    path('public/profile/<str:username>/', PublicProfileView.as_view(), name='public-profile'),
    path('report/', ReportContentView.as_view(), name='report-content'),
    path('', include(router.urls)),
]
