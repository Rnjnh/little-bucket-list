from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import MemoryViewSet

router = DefaultRouter()
router.register('', MemoryViewSet, basename='memory')

urlpatterns = [
    path('', include(router.urls)),
]
