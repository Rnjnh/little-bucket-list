from datetime import date

from rest_framework import permissions, viewsets
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.bucketlists.models import BucketListItem
from apps.bucketlists.serializers import BucketListItemSerializer
from .models import (
    CalendarEvent,
    TravelActivity,
    TravelDestination,
    TravelPackingItem,
    TravelPhoto,
    TravelPlan,
)
from .serializers import (
    CalendarEventSerializer,
    TravelActivitySerializer,
    TravelDestinationSerializer,
    TravelPackingItemSerializer,
    TravelPhotoSerializer,
    TravelPlanSerializer,
)


class CalendarEventViewSet(viewsets.ModelViewSet):
    serializer_class = CalendarEventSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        qs = CalendarEvent.objects.filter(user=self.request.user).select_related('category', 'bucket_list_item')
        params = self.request.query_params
        if params.get('category'):
            qs = qs.filter(category_id=params['category'])
        if params.get('start_date'):
            qs = qs.filter(start_datetime__date__gte=params['start_date'])
        if params.get('end_date'):
            qs = qs.filter(start_datetime__date__lte=params['end_date'])
        return qs

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class CalendarFeedView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        category_id = request.query_params.get('category')
        events_qs = CalendarEvent.objects.filter(user=request.user).select_related('category', 'bucket_list_item')
        items_qs = BucketListItem.objects.filter(
            user=request.user,
            is_archived=False,
            target_date__isnull=False,
        ).select_related('category')

        if category_id:
            events_qs = events_qs.filter(category_id=category_id)
            items_qs = items_qs.filter(category_id=category_id)

        upcoming_deadlines = items_qs.filter(
            target_date__gte=date.today(),
            status__in=[BucketListItem.Status.PENDING, BucketListItem.Status.IN_PROGRESS],
        ).order_by('target_date')[:10]

        return Response({
            'events': CalendarEventSerializer(events_qs, many=True, context={'request': request}).data,
            'target_date_items': BucketListItemSerializer(items_qs, many=True, context={'request': request}).data,
            'upcoming_deadlines': BucketListItemSerializer(upcoming_deadlines, many=True, context={'request': request}).data,
        })


class TravelPlanViewSet(viewsets.ModelViewSet):
    serializer_class = TravelPlanSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    pagination_class = None
    search_fields = ['title', 'destination_name', 'country', 'city']

    def get_queryset(self):
        return (
            TravelPlan.objects.filter(user=self.request.user)
            .prefetch_related('destinations', 'activities', 'packing_items', 'photos')
        )

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class TravelDestinationViewSet(viewsets.ModelViewSet):
    serializer_class = TravelDestinationSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return TravelDestination.objects.filter(travel_plan__user=self.request.user)


class TravelActivityViewSet(viewsets.ModelViewSet):
    serializer_class = TravelActivitySerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return TravelActivity.objects.filter(travel_plan__user=self.request.user)


class TravelPackingItemViewSet(viewsets.ModelViewSet):
    serializer_class = TravelPackingItemSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return TravelPackingItem.objects.filter(travel_plan__user=self.request.user)


class TravelPhotoViewSet(viewsets.ModelViewSet):
    serializer_class = TravelPhotoSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    pagination_class = None

    def get_queryset(self):
        return TravelPhoto.objects.filter(travel_plan__user=self.request.user)
