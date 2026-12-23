from decimal import Decimal
from rest_framework import serializers
from .models import Order, OrderItem
from apps.books.serializers import BookDetailSerializer


class OrderItemSerializer(serializers.ModelSerializer):
    book = BookDetailSerializer(read_only=True)
    unit_price = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal('0.00'))
    subtotal = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal('0.00'))

    class Meta:
        model = OrderItem
        fields = ('id', 'book', 'quantity', 'unit_price', 'subtotal')
        read_only_fields = ('id', 'book', 'quantity', 'unit_price', 'subtotal')


class CheckoutInputSerializer(serializers.Serializer):
    shipping_address = serializers.CharField(required=False, allow_blank=True, default='')
    shipping_city = serializers.CharField(required=False, allow_blank=True, default='')
    shipping_state = serializers.CharField(required=False, allow_blank=True, default='')
    shipping_postal_code = serializers.CharField(required=False, allow_blank=True, default='')
    shipping_country = serializers.CharField(required=False, allow_blank=True, default='')


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    user_email = serializers.EmailField(source='user.email', read_only=True)
    total_amount = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=Decimal('0.00'))

    class Meta:
        model = Order
        fields = (
            'id', 
            'user_email', 
            'total_amount', 
            'status', 
            'payment_status', 
            'items', 
            'created_at',
        )
        read_only_fields = (
            'id', 
            'user_email', 
            'total_amount', 
            'status', 
            'payment_status', 
            'items', 
            'created_at',
        )