from rest_framework import generics, permissions, status
from rest_framework.response import Response
from django.contrib.auth import get_user_model

from .serializers import (
    RegisterSerializer,
    UserSerializer,
    SellerRegistrationSerializer,
    SellerProfileSerializer
)
from .services import UserService

User = get_user_model()

class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = [permissions.AllowAny]
    serializer_class = RegisterSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class UserProfileView(generics.RetrieveUpdateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user

    def update(self, request, *args, **kwargs):
        user = self.get_object()
        
        # Update user standard fields (first_name, last_name, phone_number)
        user_serializer = self.get_serializer(user, data=request.data, partial=True)
        user_serializer.is_valid(raise_exception=True)
        user_serializer.save()

        # Handle nested profile updates (address, city, state, postal_code, country)
        profile_data = request.data.get('profile')
        if profile_data and isinstance(profile_data, dict):
            UserService.update_user_profile(user, profile_data)

        return Response(UserSerializer(user).data, status=status.HTTP_200_OK)


class ApplySellerView(generics.CreateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = SellerRegistrationSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        seller_profile = UserService.create_seller_profile(
            user=request.user,
            store_name=serializer.validated_data['store_name'],
            description=serializer.validated_data.get('description', '')
        )
        return Response(SellerProfileSerializer(seller_profile).data, status=status.HTTP_201_CREATED)