from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import InspirationCollectionViewSet, InspirationIdeaViewSet, SavedIdeaViewSet

router = DefaultRouter()
router.register('collections', InspirationCollectionViewSet, basename='inspiration-collection')
router.register('ideas', InspirationIdeaViewSet, basename='inspiration-idea')
router.register('saved', SavedIdeaViewSet, basename='saved-idea')

urlpatterns = [
    path('', include(router.urls)),
]
