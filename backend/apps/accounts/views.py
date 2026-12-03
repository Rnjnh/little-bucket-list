import secrets
import uuid
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.core.mail import send_mail
from django.db import transaction
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from apps.bucketlists.models import BucketList, BucketListItem, Category
from apps.memories.models import Memory
from apps.planner.models import CalendarEvent, TravelPlan
from .models import UserPreference, UserProfile
from .serializers import (
    ChangeEmailSerializer,
    ChangePasswordSerializer,
    ForgotPasswordSerializer,
    RegisterSerializer,
    ResetPasswordSerializer,
    UserPreferenceSerializer,
    UserProfileSerializer,
    UserSerializer,
)

User = get_user_model()


def get_tokens_for_user(user):
    refresh = RefreshToken.for_user(user)
    return {
        'refresh': str(refresh),
        'access': str(refresh.access_token),
    }


def _send_verification_email(user):
    verify_url = f'{settings.FRONTEND_URL}/verify-email?token={user.email_verification_token}'
    send_mail(
        subject='Verify your Little Bucket List email',
        message=f'Welcome to Little Bucket List!\n\nPlease verify your email by visiting:\n{verify_url}',
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=True,
    )


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth'

    @transaction.atomic
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        BucketList.objects.create(
            user=user,
            title='My Little Bucket List',
            description='A cozy space for all my dreams, adventures, and little joys.',
            is_default=True,
        )
        _send_verification_email(user)
        tokens = get_tokens_for_user(user)
        return Response(
            {
                'user': UserSerializer(user, context={'request': request}).data,
                'tokens': tokens,
                'message': 'Account created! Please check your email to verify your address.',
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        email = (request.data.get('email') or '').lower().strip()
        password = request.data.get('password') or ''
        if not email or not password:
            return Response(
                {'detail': 'Email and password are required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = authenticate(request, email=email, password=password)
        if not user:
            # Check if user exists but is inactive
            existing = User.objects.filter(email=email).first()
            if existing and not existing.is_active:
                return Response(
                    {'detail': 'Your account has been deactivated. Please contact support.'},
                    status=status.HTTP_403_FORBIDDEN,
                )
            return Response(
                {'detail': 'Invalid email or password.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        UserProfile.objects.get_or_create(user=user, defaults={'display_name': user.username})
        UserPreference.objects.get_or_create(user=user)
        tokens = get_tokens_for_user(user)
        return Response(
            {
                'user': UserSerializer(user, context={'request': request}).data,
                'tokens': tokens,
            }
        )


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get('refresh')
        if refresh_token:
            try:
                token = RefreshToken(refresh_token)
                token.blacklist()
            except Exception:
                pass
        return Response({'detail': 'Logged out successfully.'})


class VerifyEmailView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        token = request.data.get('token')
        if not token:
            return Response({'detail': 'Verification token is required.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            token_uuid = uuid.UUID(str(token))
        except ValueError:
            return Response({'detail': 'Invalid verification token.'}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.filter(email_verification_token=token_uuid).first()
        if not user:
            return Response({'detail': 'Invalid or expired verification token.'}, status=status.HTTP_400_BAD_REQUEST)

        user.is_email_verified = True
        user.save(update_fields=['is_email_verified', 'updated_at'])
        return Response({'detail': 'Email verified successfully.'})


class ResendVerificationView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_scope = 'auth'

    def post(self, request):
        user = request.user
        if user.is_email_verified:
            return Response({'detail': 'Your email is already verified.'})
        user.email_verification_token = uuid.uuid4()
        user.save(update_fields=['email_verification_token'])
        _send_verification_email(user)
        return Response({'detail': 'Verification email sent.'})


class ForgotPasswordView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        serializer = ForgotPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email'].lower().strip()
        user = User.objects.filter(email=email, is_active=True).first()
        if user:
            token = secrets.token_urlsafe(32)
            user.password_reset_token = token
            user.password_reset_expires_at = timezone.now() + timedelta(hours=2)
            user.save(update_fields=['password_reset_token', 'password_reset_expires_at'])
            reset_url = f'{settings.FRONTEND_URL}/reset-password?token={token}'
            send_mail(
                subject='Reset your Little Bucket List password',
                message=f'Click the link below to reset your password (valid for 2 hours):\n{reset_url}',
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=True,
            )
        return Response({'detail': 'If an account with that email exists, a password reset link has been sent.'})


class ResetPasswordView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        serializer = ResetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        token = serializer.validated_data['token']
        new_password = serializer.validated_data['new_password']

        user = User.objects.filter(
            password_reset_token=token,
            password_reset_expires_at__gt=timezone.now(),
        ).first()
        if not user:
            return Response({'detail': 'Invalid or expired reset token.'}, status=status.HTTP_400_BAD_REQUEST)

        user.set_password(new_password)
        user.password_reset_token = ''
        user.password_reset_expires_at = None
        user.save(update_fields=['password', 'password_reset_token', 'password_reset_expires_at', 'updated_at'])
        return Response({'detail': 'Password has been reset successfully.'})


class GoogleAuthView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        if not settings.GOOGLE_CLIENT_ID:
            return Response(
                {'detail': 'Google authentication is not configured on this server (GOOGLE_CLIENT_ID missing).'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(
            {'detail': 'Google token verification endpoint ready when google-auth credentials are provided.'},
            status=status.HTTP_501_NOT_IMPLEMENTED,
        )


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get(self, request):
        UserProfile.objects.get_or_create(user=request.user, defaults={'display_name': request.user.username})
        UserPreference.objects.get_or_create(user=request.user)
        return Response(UserSerializer(request.user, context={'request': request}).data)

    def patch(self, request):
        user = request.user
        profile, _ = UserProfile.objects.get_or_create(user=user)
        preferences, _ = UserPreference.objects.get_or_create(user=user)

        if 'username' in request.data:
            new_username = str(request.data['username']).strip()
            if new_username and User.objects.filter(username__iexact=new_username).exclude(pk=user.pk).exists():
                return Response({'username': ['This username is already taken.']}, status=status.HTTP_400_BAD_REQUEST)
            if new_username:
                user.username = new_username
                user.save(update_fields=['username', 'updated_at'])

        profile_data = request.data.get('profile', request.data)
        if isinstance(profile_data, dict) or hasattr(request, 'FILES'):
            p_serializer = UserProfileSerializer(
                profile,
                data=profile_data,
                partial=True,
                context={'request': request},
            )
            p_serializer.is_valid(raise_exception=True)
            p_serializer.save()

        pref_data = request.data.get('preferences')
        if isinstance(pref_data, dict):
            pref_serializer = UserPreferenceSerializer(preferences, data=pref_data, partial=True)
            pref_serializer.is_valid(raise_exception=True)
            pref_serializer.save()

        user.refresh_from_db()
        return Response(UserSerializer(user, context={'request': request}).data)


class ChangePasswordView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = request.user
        if not user.check_password(serializer.validated_data['current_password']):
            return Response({'current_password': ['Current password is incorrect.']}, status=status.HTTP_400_BAD_REQUEST)
        user.set_password(serializer.validated_data['new_password'])
        user.save(update_fields=['password', 'updated_at'])
        return Response({'detail': 'Password updated successfully.'})


class ChangeEmailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangeEmailSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = request.user
        if not user.check_password(serializer.validated_data['password']):
            return Response({'password': ['Password is incorrect.']}, status=status.HTTP_400_BAD_REQUEST)
        user.email = serializer.validated_data['new_email']
        user.is_email_verified = False
        user.email_verification_token = uuid.uuid4()
        user.save(update_fields=['email', 'is_email_verified', 'email_verification_token', 'updated_at'])
        _send_verification_email(user)
        return Response({'detail': 'Email updated. Please verify your new email address.', 'email': user.email})


class DeleteAccountView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request):
        password = request.data.get('password', '')
        if not request.user.check_password(password):
            return Response({'detail': 'Password confirmation is required to delete your account.'}, status=status.HTTP_400_BAD_REQUEST)
        request.user.delete()
        return Response({'detail': 'Account deleted permanently.'}, status=status.HTTP_200_OK)


class ExportPersonalDataView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        bucket_lists = []
        for bl in BucketList.objects.filter(user=user).prefetch_related('items__category', 'items__tags'):
            items = [
                {
                    'title': item.title,
                    'description': item.description,
                    'category': item.category.name if item.category else None,
                    'status': item.status,
                    'priority': item.priority,
                    'target_date': item.target_date.isoformat() if item.target_date else None,
                    'location': item.location,
                    'estimated_budget': str(item.estimated_budget) if item.estimated_budget is not None else None,
                    'actual_expenditure': str(item.actual_expenditure) if item.actual_expenditure is not None else None,
                    'personal_notes': item.personal_notes,
                    'tags': [t.name for t in item.tags.all()],
                    'is_favourite': item.is_favourite,
                    'completion_date': item.completion_date.isoformat() if item.completion_date else None,
                }
                for item in bl.items.all()
            ]
            bucket_lists.append({'title': bl.title, 'description': bl.description, 'items': items})

        memories = [
            {
                'title': m.title,
                'caption': m.caption,
                'description': m.description,
                'reflection': m.reflection,
                'memory_date': m.memory_date.isoformat() if m.memory_date else None,
                'location': m.location,
                'mood': m.mood,
            }
            for m in Memory.objects.filter(user=user)
        ]
        travel_plans = [
            {
                'title': tp.title,
                'destination_name': tp.destination_name,
                'country': tp.country,
                'city': tp.city,
                'start_date': tp.start_date.isoformat() if tp.start_date else None,
                'end_date': tp.end_date.isoformat() if tp.end_date else None,
                'estimated_budget': str(tp.estimated_budget) if tp.estimated_budget is not None else None,
                'travel_notes': tp.travel_notes,
            }
            for tp in TravelPlan.objects.filter(user=user)
        ]
        events = [
            {
                'title': ev.title,
                'description': ev.description,
                'start_datetime': ev.start_datetime.isoformat(),
                'location': ev.location,
                'is_completed': ev.is_completed,
            }
            for ev in CalendarEvent.objects.filter(user=user)
        ]

        return Response(
            {
                'exported_at': timezone.now().isoformat(),
                'user': UserSerializer(user, context={'request': request}).data,
                'bucket_lists': bucket_lists,
                'memories': memories,
                'travel_plans': travel_plans,
                'calendar_events': events,
            }
        )


class RestorePersonalDataView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        data = request.data
        bucket_lists_data = data.get('bucket_lists', [])
        if not isinstance(bucket_lists_data, list):
            return Response({'detail': 'Invalid backup format.'}, status=status.HTTP_400_BAD_REQUEST)

        restored_lists = 0
        restored_items = 0
        for bl_data in bucket_lists_data:
            title = (bl_data.get('title') or 'Restored Bucket List')[:150]
            bl, created = BucketList.objects.get_or_create(
                user=request.user,
                title=title,
                defaults={'description': bl_data.get('description', '')},
            )
            if created:
                restored_lists += 1
            for item_data in bl_data.get('items', []):
                cat = None
                cat_name = item_data.get('category')
                if cat_name:
                    cat = Category.objects.filter(name__iexact=cat_name).first()
                BucketListItem.objects.create(
                    bucket_list=bl,
                    user=request.user,
                    category=cat,
                    title=(item_data.get('title') or 'Untitled Dream')[:200],
                    description=item_data.get('description', ''),
                    status=item_data.get('status', BucketListItem.Status.PENDING),
                    priority=item_data.get('priority', BucketListItem.Priority.MEDIUM),
                    location=item_data.get('location', ''),
                    personal_notes=item_data.get('personal_notes', ''),
                    is_favourite=bool(item_data.get('is_favourite', False)),
                )
                restored_items += 1

        return Response(
            {
                'detail': f'Restored {restored_lists} list(s) and {restored_items} dream(s).',
                'restored_lists': restored_lists,
                'restored_items': restored_items,
            }
        )
