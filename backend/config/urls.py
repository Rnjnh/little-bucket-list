from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path('django-admin/', admin.site.urls),
    path('api/auth/', include('apps.accounts.urls')),
    path('api/bucketlists/', include('apps.bucketlists.urls')),
    path('api/inspiration/', include('apps.inspiration.urls')),
    path('api/planner/', include('apps.planner.urls')),
    path('api/memories/', include('apps.memories.urls')),
    path('api/social/', include('apps.social.urls')),
    path('api/core/', include('apps.core.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
