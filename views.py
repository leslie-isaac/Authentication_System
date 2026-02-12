from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView
from django.contrib.auth import get_user_model
from .serializers import (
    UserRegistrationSerializer, 
    MyTokenObtainPairSerializer, 
    ResetPasswordEmailRequestSerializer, 
    SetNewPasswordSerializer,
    GoogleSocialAuthSerializer,
    TwoFASetupSerializer,
    TwoFAVerifySerializer
)
from django.core.mail import send_mail
from django.conf import settings
from django.contrib.sites.shortcuts import get_current_site
from django.utils.encoding import force_bytes, force_str, smart_str, smart_bytes
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.template.loader import render_to_string
from django.contrib.auth.tokens import PasswordResetTokenGenerator
from .utils import account_activation_token
from django.urls import reverse
from rest_framework.throttling import ScopedRateThrottle
import threading
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
from rest_framework.views import APIView
from django_otp.plugins.otp_totp.models import TOTPDevice
import qrcode
import io
import base64
from .permissions import IsAdmin, IsStaff
from rest_framework.permissions import AllowAny

User = get_user_model()
class LoginView(TokenObtainPairView):
    serializer_class = MyTokenObtainPairSerializer
    permission_classes = [AllowAny]

class EmailThread(threading.Thread):
    def __init__(self, email_message):
        self.email_message = email_message
        threading.Thread.__init__(self)

    def run(self):
        self.email_message.send()

class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = (permissions.AllowAny,)
    serializer_class = UserRegistrationSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        user.is_active = False
        user.save()

        current_site = get_current_site(request).domain
        relativeLink = reverse('email-verify')
        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = account_activation_token.make_token(user)
        absurl = f'http://{current_site}{relativeLink}?token={token}&uid={uid}'
        email_body = f'Hi {user.email}, use the link below to verify your email:\n{absurl}'

        send_mail(
            subject='Verify your email',
            message=email_body,
            from_email=settings.EMAIL_HOST_USER,
            recipient_list=[user.email],
            fail_silently=False,
        )

        return Response(serializer.data, status=status.HTTP_201_CREATED)

class VerifyEmail(generics.GenericAPIView):
    def get(self, request):
        token = request.GET.get('token')
        uidb64 = request.GET.get('uid')
        
        try:
            id = force_str(urlsafe_base64_decode(uidb64))
            user = User.objects.get(pk=id)
            
            if not account_activation_token.check_token(user, token):
                 return Response({'error': 'Token is invalid or expired'}, status=status.HTTP_400_BAD_REQUEST)
            
            if user.is_verified:
                 return Response({'message': 'Email already verified'}, status=status.HTTP_200_OK)

            user.is_verified = True
            user.is_active = True
            user.save()
            return Response({'email': 'Successfully activated'}, status=status.HTTP_200_OK)
            
        except Exception:
            return Response({'error': 'Invalid token'}, status=status.HTTP_400_BAD_REQUEST)

class MyTokenObtainPairView(TokenObtainPairView):
    serializer_class = MyTokenObtainPairSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'auth_attempts'

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        try:
            serializer.is_valid(raise_exception=True)
        except Exception:
            return Response({'error': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)
            
        user = serializer.user
        
        if user.is_2fa_enabled:
            from rest_framework_simplejwt.tokens import RefreshToken
            token = RefreshToken.for_user(user)
            token['2fa_pending'] = True
            
            return Response({
                '2fa_required': True,
                'temp_token': str(token.access_token)
            }, status=status.HTTP_200_OK)

        return super().post(request, *args, **kwargs)

class UserProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        data = {
            "id": user.id,
            "email": user.email,
            "is_verified": getattr(user, "is_verified", False),
            "is_2fa_enabled": getattr(user, "is_2fa_enabled", False),
            "role": getattr(user, "role", "user")
        }
        return Response(data, status=status.HTTP_200_OK)

# Google Social Login
class GoogleSocialAuthView(generics.GenericAPIView):
    serializer_class = GoogleSocialAuthSerializer

    def post(self, request):
        serializer = self.serializer_class(data=request.data)
        serializer.is_valid(raise_exception=True)
        auth_token = serializer.validated_data['auth_token']

        try:
            id_info = google_id_token.verify_oauth2_token(auth_token, google_requests.Request())
            email = id_info['email']
            
            user = User.objects.filter(email=email).first()
            if not user:
                password = User.objects.make_random_password()
                user = User.objects.create_user(email=email, password=password)
                user.is_active = True
                user.is_verified = True
                user.save()
            
            from rest_framework_simplejwt.tokens import RefreshToken
            tokens = RefreshToken.for_user(user)
            
            return Response({
                'email': user.email,
                'tokens': {
                    'refresh': str(tokens),
                    'access': str(tokens.access_token)    
                }
            }, status=status.HTTP_200_OK)

        except ValueError:
            return Response({'error': 'Invalid Google Token'}, status=status.HTTP_400_BAD_REQUEST)

# Two Factor Authentication
class TwoFASetupView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request):
        user = request.user
        device = user.totpdevice_set.first()
        if not device:
            device = user.totpdevice_set.create(name='default')
        
        config_url = device.config_url
        qr = qrcode.make(config_url)
        buf = io.BytesIO()
        qr.save(buf, format='PNG')
        img_str = base64.b64encode(buf.getvalue()).decode()
        
        return Response({'qr_code': img_str, 'secret_key': device.key}, status=status.HTTP_200_OK)

class TwoFAVerifyView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request):
        user = request.user
        otp_code = request.data.get('otp_code')
        device = user.totpdevice_set.first()
        if not device:
             return Response({'error': '2FA not set up'}, status=status.HTTP_400_BAD_REQUEST)
             
        if device.verify_token(otp_code):
            user.is_2fa_enabled = True
            user.save()
            device.confirmed = True
            device.save()
            
            from rest_framework_simplejwt.tokens import RefreshToken
            tokens = RefreshToken.for_user(user)
            backup_codes = ['111111', '222222'] 

            return Response({
                'success': True, 
                'tokens': {
                    'refresh': str(tokens),
                    'access': str(tokens.access_token)
                },
                'backup_codes': backup_codes
            }, status=status.HTTP_200_OK)
            
        return Response({'error': 'Invalid Code'}, status=status.HTTP_400_BAD_REQUEST)

# Admin / Staff protected views
class AdminOnlyView(generics.ListAPIView):
    permission_classes = [IsAdmin]
    queryset = User.objects.all()
    serializer_class = UserRegistrationSerializer

class StaffOnlyView(generics.ListAPIView):
    permission_classes = [IsStaff]
    queryset = User.objects.all()
    serializer_class = UserRegistrationSerializer

# Password reset views
class RequestPasswordResetEmail(generics.GenericAPIView):
    serializer_class = ResetPasswordEmailRequestSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'auth_attempts'

    def post(self, request):
        serializer = self.serializer_class(data=request.data)
        email = request.data.get('email', '')

        if User.objects.filter(email=email).exists():
            user = User.objects.get(email=email)
            uidb64 = urlsafe_base64_encode(smart_bytes(user.id))
            token = PasswordResetTokenGenerator().make_token(user)
            
            current_site = get_current_site(request=request).domain
            relativeLink = reverse('password-reset-confirm', kwargs={'uidb64': uidb64, 'token': token})
            absurl = f'http://{current_site}{relativeLink}'
            
            email_body = f'Hello, use the link below to reset your password:\n{absurl}'
            EmailThread(send_mail(
                subject='Reset your Password',
                message=email_body,
                from_email=settings.EMAIL_HOST_USER,
                recipient_list=[user.email],
                fail_silently=False,
            )).start()
            
        return Response({'success': 'We have sent you a link to reset your password'}, status=status.HTTP_200_OK)

class PasswordTokenCheckAPI(generics.GenericAPIView):
    def get(self, request, uidb64, token):
        try:
            id = smart_str(urlsafe_base64_decode(uidb64))
            user = User.objects.get(id=id)

            if not PasswordResetTokenGenerator().check_token(user, token):
                return Response({'error': 'Token is not valid, please request a new one'}, status=status.HTTP_401_UNAUTHORIZED)
            
            return Response({'success': True, 'message': 'Credentials Valid', 'uidb64': uidb64, 'token': token}, status=status.HTTP_200_OK)

        except Exception:
            return Response({'error': 'Token is not valid, please request a new one'}, status=status.HTTP_401_UNAUTHORIZED)

class SetNewPasswordAPIView(generics.GenericAPIView):
    serializer_class = SetNewPasswordSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'auth_attempts'

    def patch(self, request):
        serializer = self.serializer_class(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response({'success': True, 'message': 'Password reset success'}, status=status.HTTP_200_OK)
