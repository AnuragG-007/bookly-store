from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .admin_views import AdminSellerApprovalViewSet

router = DefaultRouter()
router.register(r'sellers', AdminSellerApprovalViewSet, basename='admin-sellers')

urlpatterns = [
    path('', include(router.urls)),
]