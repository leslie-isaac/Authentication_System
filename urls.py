from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    RegisterView, 
    MyTokenObtainPairView, 
    UserProfileView, 
    VerifyEmail,
    RequestPasswordResetEmail,
    PasswordTokenCheckAPI,
    SetNewPasswordAPIView,
    GoogleSocialAuthView,
    TwoFASetupView,
    TwoFAVerifyView,
    AdminOnlyView,
    StaffOnlyView,
    LoginView
)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='auth_register'),
    path('login/', LoginView.as_view(), name='alogin'),
    path('email-verify/', VerifyEmail.as_view(), name='email-verify'),
    path('login/', MyTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('google-login/', GoogleSocialAuthView.as_view(), name='google-login'),
    
    path('2fa/setup/', TwoFASetupView.as_view(), name='2fa-setup'),
    path('2fa/verify/', TwoFAVerifyView.as_view(), name='2fa-verify'),
    
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('profile/', UserProfileView.as_view(), name='user_profile'),
    
    path('admin-dashboard/', AdminOnlyView.as_view(), name='admin-dashboard'),
    path('staff-dashboard/', StaffOnlyView.as_view(), name='staff-dashboard'),
    
    path('password-reset/', RequestPasswordResetEmail.as_view(), name='password-reset'),
    path('password-reset-confirm/<uidb64>/<token>/', PasswordTokenCheckAPI.as_view(), name='password-reset-confirm'),
    path('password-reset-complete/', SetNewPasswordAPIView.as_view(), name='password-reset-complete'),
]


