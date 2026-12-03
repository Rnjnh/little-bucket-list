from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    CalendarEventViewSet,
    CalendarFeedView,
    TravelActivityViewSet,
    TravelDestinationViewSet,
    TravelPackingItemViewSet,
    TravelPhotoViewSet,
    TravelPlanViewSet,
)

router = DefaultRouter()
router.register('events', CalendarEventViewSet, basename='calendar-event')
router.register('travel-plans', TravelPlanViewSet, basename='travel-plan')
router.register('travel-destinations', TravelDestinationViewSet, basename='travel-destination')
router.register('travel-activities', TravelActivityViewSet, basename='travel-activity')
router.register('travel-packing', TravelPackingItemViewSet, basename='travel-packing')
router.register('travel-photos', TravelPhotoViewSet, basename='travel-photo')

urlpatterns = [
    path('calendar-feed/', CalendarFeedView.as_view(), name='calendar-feed'),
    path('', include(router.urls)),
]
