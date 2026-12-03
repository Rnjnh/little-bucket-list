from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    ChangeEmailView,
    ChangePasswordView,
    DeleteAccountView,
    ExportPersonalDataView,
    ForgotPasswordView,
    GoogleAuthView,
    LoginView,
    LogoutView,
    MeView,
    RegisterView,
    ResendVerificationView,
    ResetPasswordView,
    RestorePersonalDataView,
    VerifyEmailView,
)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='auth-register'),
    path('login/', LoginView.as_view(), name='auth-login'),
    path('logout/', LogoutView.as_view(), name='auth-logout'),
    path('token/refresh/', TokenRefreshView.as_view(), name='auth-token-refresh'),
    path('verify-email/', VerifyEmailView.as_view(), name='auth-verify-email'),
    path('resend-verification/', ResendVerificationView.as_view(), name='auth-resend-verification'),
    path('forgot-password/', ForgotPasswordView.as_view(), name='auth-forgot-password'),
    path('reset-password/', ResetPasswordView.as_view(), name='auth-reset-password'),
    path('google/', GoogleAuthView.as_view(), name='auth-google'),
    path('me/', MeView.as_view(), name='auth-me'),
    path('change-password/', ChangePasswordView.as_view(), name='auth-change-password'),
    path('change-email/', ChangeEmailView.as_view(), name='auth-change-email'),
    path('delete-account/', DeleteAccountView.as_view(), name='auth-delete-account'),
    path('export-data/', ExportPersonalDataView.as_view(), name='auth-export-data'),
    path('restore-data/', RestorePersonalDataView.as_view(), name='auth-restore-data'),
]
