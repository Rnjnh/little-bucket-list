from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AchievementsView,
    BucketListItemViewSet,
    BucketListViewSet,
    CategoryViewSet,
    DashboardStatsView,
)

router = DefaultRouter()
router.register('categories', CategoryViewSet, basename='category')
router.register('lists', BucketListViewSet, basename='bucketlist')
router.register('items', BucketListItemViewSet, basename='bucketlistitem')

urlpatterns = [
    path('dashboard/', DashboardStatsView.as_view(), name='dashboard-stats'),
    path('achievements/', AchievementsView.as_view(), name='achievements-list'),
    path('', include(router.urls)),
]
