from rest_framework import serializers
from .models import Rental
from apps.books.serializers import BookDetailSerializer
from apps.books.models import Book


class RentalCreateSerializer(serializers.Serializer):
    book_id = serializers.UUIDField()
    rental_days = serializers.IntegerField(min_value=1, max_value=180, default=14)

    def validate_book_id(self, value):
        try:
            book = Book.objects.get(id=value)
        except Book.DoesNotExist:
            raise serializers.ValidationError("Book not found.")

        if not getattr(book, 'rent_available', True):
            raise serializers.ValidationError("This book is not available for rent.")

        if getattr(book, 'stock_quantity', 1) < 1:
            raise serializers.ValidationError("This book is currently out of stock.")

        return value


class RentalSerializer(serializers.ModelSerializer):
    book = BookDetailSerializer(read_only=True)
    user_email = serializers.EmailField(source='user.email', read_only=True)

    class Meta:
        model = Rental
        fields = (
            'id',
            'user_email',
            'book',
            'rental_date',
            'return_due_date',
            'return_requested_at',
            'returned_at',
            'rental_fee',
            'status',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'user_email',
            'rental_date',
            'return_requested_at',
            'returned_at',
            'status',
            'created_at',
            'updated_at',
        )
