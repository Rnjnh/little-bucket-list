from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from apps.core.uploads import validate_image_file
from .models import UserPreference, UserProfile

User = get_user_model()


class UserProfileSerializer(serializers.ModelSerializer):
    avatar_display = serializers.SerializerMethodField()

    class Meta:
        model = UserProfile
        fields = [
            'display_name',
            'avatar',
            'avatar_url',
            'avatar_display',
            'bio',
            'location',
            'interests',
            'is_public_profile',
            'show_completed_only',
            'dream_of_the_month',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['created_at', 'updated_at']

    def get_avatar_display(self, obj):
        if obj.avatar:
            request = self.context.get('request')
            return request.build_absolute_uri(obj.avatar.url) if request else obj.avatar.url
        return obj.avatar_url or ''

    def validate_avatar(self, value):
        validate_image_file(value)
        return value


class UserPreferenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserPreference
        fields = [
            'theme_mode',
            'pastel_theme',
            'email_reminders',
            'notify_upcoming_dates',
            'notify_achievements',
            'notify_monthly_summary',
            'notify_shared_updates',
            'onboarding_completed',
        ]


class UserSerializer(serializers.ModelSerializer):
    profile = UserProfileSerializer(read_only=True)
    preferences = UserPreferenceSerializer(read_only=True)

    class Meta:
        model = User
        fields = [
            'id',
            'email',
            'username',
            'role',
            'is_email_verified',
            'is_active',
            'created_at',
            'profile',
            'preferences',
        ]
        read_only_fields = ['id', 'email', 'role', 'is_email_verified', 'is_active', 'created_at']


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    display_name = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ['email', 'username', 'password', 'display_name']

    def validate_email(self, value):
        email = value.lower().strip()
        if User.objects.filter(email=email).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return email

    def validate_username(self, value):
        username = value.strip()
        if User.objects.filter(username__iexact=username).exists():
            raise serializers.ValidationError('This username is already taken.')
        return username

    def validate_password(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        display_name = validated_data.pop('display_name', '') or validated_data['username']
        user = User.objects.create_user(
            email=validated_data['email'],
            username=validated_data['username'],
            password=validated_data['password'],
        )
        UserProfile.objects.get_or_create(user=user, defaults={'display_name': display_name})
        UserPreference.objects.get_or_create(user=user)
        return user


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=8)

    def validate_new_password(self, value):
        validate_password(value)
        return value


class ChangeEmailSerializer(serializers.Serializer):
    new_email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate_new_email(self, value):
        email = value.lower().strip()
        if User.objects.filter(email=email).exists():
            raise serializers.ValidationError('This email is already in use.')
        return email


class ForgotPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField()


class ResetPasswordSerializer(serializers.Serializer):
    token = serializers.CharField()
    new_password = serializers.CharField(write_only=True, min_length=8)

    def validate_new_password(self, value):
        validate_password(value)
        return value
