from rest_framework import permissions
from apps.users.models import User


class IsSellerUser(permissions.BasePermission):
    """
    Allows access only to authenticated users with the SELLER role who have an active profile.
    """
    def has_permission(self, request, view):
        return (
            request.user and 
            request.user.is_authenticated and 
            request.user.role == User.Role.SELLER and
            hasattr(request.user, 'seller_profile')
        )


class IsBookOwnerOrReadOnly(permissions.BasePermission):
    """
    Custom permission: Read-only for everyone, but create/update/delete 
    allowed for the book's seller or Admins.
    """
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        if not (request.user and request.user.is_authenticated):
            return False
        # Allow Super Admin or Seller
        if request.user.is_staff or request.user.role == User.Role.ADMIN:
            return True
        return request.user.role == User.Role.SELLER and hasattr(request.user, 'seller_profile')

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        # Allow Super Admin or the exact book owner
        if request.user.is_staff or request.user.role == User.Role.ADMIN:
            return True
        return hasattr(request.user, 'seller_profile') and obj.seller == request.user.seller_profile


class IsAdminOrSellerOrReadOnly(permissions.BasePermission):
    """
    Allows modification access to Admins and Sellers. Read-only for all others.
    """
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        if not (request.user and request.user.is_authenticated):
            return False
        return (
            request.user.is_staff or 
            request.user.role == User.Role.ADMIN or 
            (request.user.role == User.Role.SELLER and hasattr(request.user, 'seller_profile'))
        )