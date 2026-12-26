from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema

from .models import Order
from .serializers import OrderSerializer, CheckoutInputSerializer
from .services import OrderService


class OrderViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Order.objects.all()
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if getattr(user, 'role', None) == 'ADMIN' or user.is_staff:
            return Order.objects.all().prefetch_related('items__book').order_by('-created_at')
        return Order.objects.filter(user=user).prefetch_related('items__book').order_by('-created_at')

    @extend_schema(request=CheckoutInputSerializer, responses={201: OrderSerializer})
    @action(detail=False, methods=['post'], url_path='checkout')
    def checkout(self, request):
        serializer = CheckoutInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        checkout_key = serializer.validated_data.pop('checkout_key', None)
        
        order = OrderService.process_checkout(
            user=request.user, 
            shipping_data=serializer.validated_data,
            checkout_key=checkout_key,
        )
        
        output_serializer = self.get_serializer(order)
        return Response(output_serializer.data, status=status.HTTP_201_CREATED)
