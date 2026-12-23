from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework.exceptions import ValidationError
from .models import SellerProfile, UserProfile

User = get_user_model()


class UserService:
    @staticmethod
    @transaction.atomic
    def create_seller_profile(user, store_name: str, description: str = '') -> SellerProfile:
        if hasattr(user, 'seller_profile'):
            raise ValidationError({'detail': 'A seller profile already exists for this account.'})

        if SellerProfile.objects.filter(store_name=store_name).exists():
            raise ValidationError({'store_name': 'A store with this name already exists.'})

        seller_profile = SellerProfile.objects.create(
            user=user,
            store_name=store_name,
            description=description,
            verified=False
        )

        # Upgrade user role to SELLER if currently CUSTOMER
        if user.role == User.Role.CUSTOMER:
            user.role = User.Role.SELLER
            user.save(update_fields=['role', 'updated_at'])

        return seller_profile

    @staticmethod
    @transaction.atomic
    def update_user_profile(user, profile_data: dict) -> UserProfile:
        profile, _ = UserProfile.objects.get_or_create(user=user)
        for attr, value in profile_data.items():
            if hasattr(profile, attr):
                setattr(profile, attr, value)
        profile.save()
        return profile