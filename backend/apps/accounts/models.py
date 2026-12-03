import uuid
from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models


class UserManager(BaseUserManager):
    """Custom manager for User model using email as the primary identifier."""

    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('An email address is required.')
        email = self.normalize_email(email)
        username = extra_fields.pop('username', None) or email.split('@')[0]
        base_username = username
        counter = 1
        while self.model.objects.filter(username=username).exists():
            username = f'{base_username}{counter}'
            counter += 1
        user = self.model(email=email, username=username, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', User.Role.ADMIN)
        extra_fields.setdefault('is_email_verified', True)
        return self.create_user(email, password, **extra_fields)


class User(AbstractUser):
    class Role(models.TextChoices):
        USER = 'user', 'User'
        ADMIN = 'admin', 'Admin'

    email = models.EmailField(unique=True, db_index=True)
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.USER, db_index=True)
    is_email_verified = models.BooleanField(default=False)
    email_verification_token = models.UUIDField(default=uuid.uuid4, editable=False)
    password_reset_token = models.CharField(max_length=128, blank=True, default='')
    password_reset_expires_at = models.DateTimeField(null=True, blank=True)
    google_id = models.CharField(max_length=255, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username']

    objects = UserManager()

    class Meta:
        indexes = [
            models.Index(fields=['email', 'is_active']),
            models.Index(fields=['role']),
        ]

    @property
    def is_admin_role(self) -> bool:
        return self.role == self.Role.ADMIN or self.is_superuser

    def __str__(self):
        return self.email


class UserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    display_name = models.CharField(max_length=120, blank=True, default='')
    avatar = models.ImageField(upload_to='avatars/', null=True, blank=True)
    avatar_url = models.URLField(blank=True, default='')
    bio = models.TextField(blank=True, default='')
    location = models.CharField(max_length=150, blank=True, default='')
    interests = models.JSONField(default=list, blank=True)
    is_public_profile = models.BooleanField(default=False)
    show_completed_only = models.BooleanField(default=False)
    dream_of_the_month = models.ForeignKey(
        'bucketlists.BucketListItem',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='featured_as_dream_of_month',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f'{self.display_name or self.user.username} Profile'


class UserPreference(models.Model):
    class ThemeMode(models.TextChoices):
        LIGHT = 'light', 'Light'
        DARK = 'dark', 'Dark'

    class PastelTheme(models.TextChoices):
        BLUSH = 'blush', 'Soft Blush'
        LAVENDER = 'lavender', 'Dreamy Lavender'
        SAGE = 'sage', 'Serene Sage'
        PEACH = 'peach', 'Warm Peach'

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='preferences')
    theme_mode = models.CharField(max_length=10, choices=ThemeMode.choices, default=ThemeMode.LIGHT)
    pastel_theme = models.CharField(max_length=20, choices=PastelTheme.choices, default=PastelTheme.BLUSH)
    email_reminders = models.BooleanField(default=True)
    notify_upcoming_dates = models.BooleanField(default=True)
    notify_achievements = models.BooleanField(default=True)
    notify_monthly_summary = models.BooleanField(default=True)
    notify_shared_updates = models.BooleanField(default=True)
    onboarding_completed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f'{self.user.email} Preferences'
