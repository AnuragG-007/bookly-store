from decimal import Decimal
from rest_framework import serializers
from drf_spectacular.utils import extend_schema_field

from .models import Cart, CartItem
from apps.books.models import Book
from apps.books.serializers import BookDetailSerializer


class CartItemSerializer(serializers.ModelSerializer):
    book = BookDetailSerializer(read_only=True)
    book_id = serializers.UUIDField(write_only=True)

    class Meta:
        model = CartItem
        fields = ('id', 'book', 'book_id', 'quantity')

    def validate_quantity(self, value):
        if value <= 0:
            raise serializers.ValidationError("Quantity must be greater than zero.")
        return value

    def validate(self, attrs):
        book_id = attrs.get('book_id')
        quantity = attrs.get('quantity', 1)

        try:
            book = Book.objects.get(id=book_id)
        except Book.DoesNotExist:
            raise serializers.ValidationError({"book_id": "Book not found."})

        if not book.sale_available:
            raise serializers.ValidationError({"book_id": "This book is not available for purchase."})

        if book.stock_quantity < quantity:
            raise serializers.ValidationError({"quantity": f"Only {book.stock_quantity} unit(s) available in stock."})

        return attrs


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    total_price = serializers.SerializerMethodField()
    total_items = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = ('id', 'items', 'total_price', 'total_items', 'created_at', 'updated_at')

    @extend_schema_field(serializers.DecimalField(max_digits=10, decimal_places=2))
    def get_total_price(self, obj) -> Decimal:
        return sum(item.book.price * item.quantity for item in obj.items.all())

    @extend_schema_field(serializers.IntegerField())
    def get_total_items(self, obj) -> int:
        return sum(item.quantity for item in obj.items.all())