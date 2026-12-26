from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.db import transaction
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from .models import UserProfile, SellerProfile

User = get_user_model()


class BookHubTokenSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["role"] = user.role
        return token


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = ('id', 'address', 'city', 'state', 'postal_code', 'country', 'created_at')
        read_only_fields = ('id', 'created_at')


class SellerProfileSerializer(serializers.ModelSerializer):
    user_email = serializers.EmailField(source='user.email', read_only=True)

    class Meta:
        model = SellerProfile
        fields = ('id', 'user_email', 'store_name', 'description', 'verified', 'joined_at')
        read_only_fields = ('id', 'user_email', 'verified', 'joined_at')


class UserSerializer(serializers.ModelSerializer):
    profile = UserProfileSerializer(read_only=True)
    seller_profile = SellerProfileSerializer(read_only=True)

    class Meta:
        model = User
        fields = ('id', 'email', 'first_name', 'last_name', 'phone_number', 'role', 'is_active', 'profile', 'seller_profile')
        read_only_fields = ('id', 'role', 'is_active')


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    store_name = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ('id', 'email', 'first_name', 'last_name', 'phone_number', 'password', 'role', 'store_name')

    def validate_role(self, value):
        if value == User.Role.ADMIN:
            raise serializers.ValidationError("Cannot register directly as an ADMIN account.")
        return value

    def validate(self, attrs):
        role = attrs.get('role', User.Role.CUSTOMER)
        store_name = attrs.get('store_name')

        if role == User.Role.SELLER and not store_name:
            raise serializers.ValidationError({"store_name": "Store name is required when registering as a Seller."})

        if store_name and SellerProfile.objects.filter(store_name=store_name).exists():
            raise serializers.ValidationError({"store_name": "This store name is already in use."})

        return attrs

    @transaction.atomic
    def create(self, validated_data):
        store_name = validated_data.pop('store_name', None)

        user = User.objects.create_user(
            email=validated_data['email'],
            password=validated_data['password'],
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', ''),
            phone_number=validated_data.get('phone_number', ''),
            role=validated_data.get('role', User.Role.CUSTOMER)
        )

        UserProfile.objects.create(user=user)

        if user.role == User.Role.SELLER and store_name:
            SellerProfile.objects.create(
                user=user,
                store_name=store_name,
                verified=False
            )

        return user


class SellerRegistrationSerializer(serializers.ModelSerializer):
    store_name = serializers.CharField(max_length=255)
    description = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = SellerProfile
        fields = ('store_name', 'description')