from django.db import transaction
from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.users.models import SellerProfile, User
from apps.users.serializers import SellerProfileSerializer


class IsAdminUserPermission(permissions.BasePermission):
    """
    Allows access only to authenticated users with ADMIN role or Django superusers.
    """
    def has_permission(self, request, view):
        return bool(
            request.user and 
            request.user.is_authenticated and 
            (request.user.role == User.Role.ADMIN or request.user.is_superuser or request.user.is_staff)
        )


class AdminSellerApprovalViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminUserPermission]
    serializer_class = SellerProfileSerializer
    queryset = SellerProfile.objects.all().select_related('user').order_by('-joined_at')

    @action(detail=True, methods=['post'], url_path='approve')
    @transaction.atomic
    def approve_seller(self, request, pk=None):
        seller = self.get_object()
        
        # 1. Mark seller profile as verified (matches SellerProfile.verified field)
        seller.verified = True
        seller.save(update_fields=['verified'])

        # 2. Ensure user role is SELLER
        user = seller.user
        if user.role != User.Role.SELLER:
            user.role = User.Role.SELLER
            user.save(update_fields=['role', 'updated_at'])

        return Response(
            {'detail': f'Seller profile for {user.email} approved successfully.'},
            status=status.HTTP_200_OK
        )

    @action(detail=True, methods=['post'], url_path='reject')
    @transaction.atomic
    def reject_seller(self, request, pk=None):
        seller = self.get_object()
        
        # Mark seller profile as unverified
        seller.verified = False
        seller.save(update_fields=['verified'])

        return Response(
            {'detail': f'Seller profile for {seller.user.email} marked as unverified/rejected.'},
            status=status.HTTP_200_OK
        )