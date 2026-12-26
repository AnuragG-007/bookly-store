from rest_framework import viewsets, status, permissions, mixins, serializers
from rest_framework.exceptions import PermissionDenied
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
        rental = RentalService.request_return(serializers.UUIDField().run_validation(pk), request.user)
        return Response(RentalSerializer(rental).data, status=status.HTTP_200_OK)

    @extend_schema(responses=RentalSerializer(many=True))
    @action(detail=False, methods=['get'], url_path='store')
    def store_returns(self, request):
        user = request.user
        queryset = Rental.objects.filter(return_requested_at__isnull=False, returned_at__isnull=True)
        if not (user.is_staff or user.role == 'ADMIN'):
            if user.role != 'SELLER':
                raise PermissionDenied("Only sellers and administrators can view store returns.")
            queryset = queryset.filter(book__seller__user=user)
        rentals = queryset.select_related('book__seller', 'book__author', 'book__category', 'book__publisher', 'user')
        return Response(RentalSerializer(rentals.order_by('return_requested_at'), many=True).data)

    @extend_schema(request=None, responses={200: RentalSerializer})
    @action(detail=True, methods=['post'], url_path='confirm-return')
    def confirm_return(self, request, pk=None):
        rental = RentalService.confirm_return(serializers.UUIDField().run_validation(pk), request.user)
        return Response(RentalSerializer(rental).data, status=status.HTTP_200_OK)
