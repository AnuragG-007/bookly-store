from decimal import Decimal

from rest_framework import serializers
from .models import Category, Author, Publisher, Book
from apps.users.models import SellerProfile


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ('id', 'name', 'description')


class AuthorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Author
        fields = ('id', 'name', 'biography')


class PublisherSerializer(serializers.ModelSerializer):
    class Meta:
        model = Publisher
        fields = ('id', 'name', 'website')


class SellerProfileSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = SellerProfile
        fields = ('id', 'store_name', 'verified')


class BookDetailSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    author = AuthorSerializer(read_only=True)
    publisher = PublisherSerializer(read_only=True)
    seller = SellerProfileSummarySerializer(read_only=True)
    price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    rental_price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = Book
        fields = (
            'id', 'seller', 'category', 'author', 'publisher',
            'title', 'isbn', 'description', 'price', 'rental_price',
            'stock_quantity', 'condition', 'cover_image',
            'sale_available', 'rent_available', 'created_at', 'updated_at'
        )


class BookCreateUpdateSerializer(serializers.ModelSerializer):
    category_id = serializers.UUIDField(write_only=True)
    author_id = serializers.UUIDField(write_only=True)
    publisher_id = serializers.UUIDField(write_only=True)
    price = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal("0.00"))
    rental_price = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal("0.00"))
    expected_stock_quantity = serializers.IntegerField(min_value=0, write_only=True, required=False)

    class Meta:
        model = Book
        fields = (
            'id', 'category_id', 'author_id', 'publisher_id',
            'title', 'isbn', 'description', 'price', 'rental_price',
            'stock_quantity', 'condition', 'cover_image',
            'sale_available', 'rent_available', 'expected_stock_quantity'
        )

    def validate(self, attrs):
        if 'expected_stock_quantity' in attrs and (self.instance is None or 'stock_quantity' not in attrs):
            raise serializers.ValidationError({"expected_stock_quantity": "Only provide this value when changing stock."})
        return attrs

    def validate_stock_quantity(self, value):
        if value < 0:
            raise serializers.ValidationError("Stock quantity cannot be negative.")
        return value

    def validate_isbn(self, value):
        # Strip hyphens/spaces for standard check
        clean_isbn = value.replace('-', '').replace(' ', '')
        if len(clean_isbn) not in [10, 13]:
            raise serializers.ValidationError("ISBN must be either 10 or 13 digits long.")
        return value
