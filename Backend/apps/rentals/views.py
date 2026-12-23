from rest_framework import viewsets, status, permissions, mixins
from rest_framework.decorators import action
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema

from .models import Rental
from .serializers import RentalSerializer, RentalCreateSerializer
from .services import RentalService


class RentalViewSet(
    mixins.CreateModelMixin,
    mixins.RetrieveModelMixin,
    mixins.ListModelMixin,
    viewsets.GenericViewSet
):
    queryset = Rental.objects.all()
    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        if self.action == 'create':
            return RentalCreateSerializer
        return RentalSerializer

    def get_queryset(self):
        user = self.request.user
        RentalService.sync_overdue_rentals()
        
        is_admin = getattr(user, 'role', None) == 'ADMIN' or user.is_staff
        
        if is_admin:
            return Rental.objects.all().select_related('book', 'user').order_by('-created_at')
        return Rental.objects.filter(user=user).select_related('book').order_by('-created_at')

    @extend_schema(
        request=RentalCreateSerializer,
        responses={201: RentalSerializer}
    )
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        rental = RentalService.create_rental(
            user=request.user,
            book_id=str(serializer.validated_data['book_id']),
            rental_days=serializer.validated_data.get('rental_days', 14)
        )
        return Response(RentalSerializer(rental).data, status=status.HTTP_201_CREATED)

    @extend_schema(
        request=None,
        responses={200: RentalSerializer}
    )
    @action(detail=True, methods=['post'], url_path='return')
    def return_book(self, request, pk=None):
        rental = RentalService.process_return(rental_id=pk, user=request.user)
        return Response(RentalSerializer(rental).data, status=status.HTTP_200_OK)