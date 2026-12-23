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

    class Meta:
        model = Book
        fields = (
            'id', 'category_id', 'author_id', 'publisher_id',
            'title', 'isbn', 'description', 'price', 'rental_price',
            'stock_quantity', 'condition', 'cover_image',
            'sale_available', 'rent_available'
        )

    def validate_price(self, value):
        if value < 0:
            raise serializers.ValidationError("Price must be a positive number.")
        return value

    def validate_rental_price(self, value):
        if value < 0:
            raise serializers.ValidationError("Rental price must be a positive number.")
        return value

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