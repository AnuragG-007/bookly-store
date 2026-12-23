from django.urls import path
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
    TokenBlacklistView
)
from .views import RegisterView, UserProfileView, ApplySellerView

urlpatterns = [
    # Auth Endpoints
    path('register/', RegisterView.as_view(), name='auth_register'),
    path('login/', TokenObtainPairView.as_view(), name='auth_login'),
    path('refresh/', TokenRefreshView.as_view(), name='auth_refresh'),
    path('logout/', TokenBlacklistView.as_view(), name='auth_logout'),
    
    # Profile & Role Upgrades
    path('me/', UserProfileView.as_view(), name='auth_me'),
    path('apply-seller/', ApplySellerView.as_view(), name='apply_seller'),
]