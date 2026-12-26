from django.db import transaction
from rest_framework.exceptions import ValidationError, PermissionDenied, NotFound
from .models import Book, Category, Author, Publisher
from apps.users.models import SellerProfile


class BookService:
    @staticmethod
    def get_filtered_books(filters=None, search_query=None, ordering=None):
        queryset = Book.objects.select_related('category', 'author', 'publisher', 'seller').all()

        if search_query:
            queryset = queryset.filter(title__icontains=search_query) | \
                       queryset.filter(isbn__icontains=search_query) | \
                       queryset.filter(author__name__icontains=search_query)

        return queryset

    @staticmethod
    @transaction.atomic
    def create_book(user, validated_data) -> Book:
        if not hasattr(user, 'seller_profile'):
            raise PermissionDenied("You must have an active seller profile to list books.")

        seller_profile = user.seller_profile

        category_id = validated_data.pop('category_id')
        author_id = validated_data.pop('author_id')
        publisher_id = validated_data.pop('publisher_id')

        try:
            category = Category.objects.get(id=category_id)
        except Category.DoesNotExist:
            raise ValidationError({"category_id": "Invalid category ID."})

        try:
            author = Author.objects.get(id=author_id)
        except Author.DoesNotExist:
            raise ValidationError({"author_id": "Invalid author ID."})

        try:
            publisher = Publisher.objects.get(id=publisher_id)
        except Publisher.DoesNotExist:
            raise ValidationError({"publisher_id": "Invalid publisher ID."})

        # Ensure ISBN uniqueness check
        isbn = validated_data.get('isbn')
        if Book.objects.filter(isbn=isbn).exists():
            raise ValidationError({"isbn": "A book with this ISBN already exists."})

        book = Book.objects.create(
            seller=seller_profile,
            category=category,
            author=author,
            publisher=publisher,
            **validated_data
        )

        return book

    @staticmethod
    @transaction.atomic
    def update_book(user, book_id: str, validated_data) -> Book:
        try:
            book = Book.objects.select_for_update().get(id=book_id)
        except Book.DoesNotExist:
            raise NotFound("Book not found.")

        if not hasattr(user, 'seller_profile') or book.seller != user.seller_profile:
            raise PermissionDenied("You do not have permission to update this book.")

        expected_stock = validated_data.pop('expected_stock_quantity', None)
        if expected_stock is not None and expected_stock != book.stock_quantity:
            raise ValidationError({"stock_quantity": "Stock changed since you opened this listing. Reopen the listing to review the current quantity."})

        for field, model in (('category_id', Category), ('author_id', Author), ('publisher_id', Publisher)):
            if field in validated_data and not model.objects.filter(pk=validated_data[field]).exists():
                raise ValidationError({field: "This record no longer exists."})

        for attr, value in validated_data.items():
            setattr(book, attr, value)

        book.save()
        return book

    @staticmethod
    @transaction.atomic
    def delete_book(user, book_id: str):
        try:
            book = Book.objects.select_for_update().get(id=book_id)
        except Book.DoesNotExist:
            raise NotFound("Book not found.")

        if not hasattr(user, 'seller_profile') or book.seller != user.seller_profile:
            raise PermissionDenied("You do not have permission to delete this book.")

        if book.rentals.exists():
            raise ValidationError("This listing has rental history. Turn off sale and rental availability to delist it.")
        if book.cartitem_set.exists() or book.orderitem_set.exists():
            raise ValidationError("This listing is in a cart or order. Turn off sale and rental availability to delist it.")
        book.delete()


class MasterDataService:
    @staticmethod
    def create_category(validated_data) -> Category:
        return Category.objects.create(**validated_data)

    @staticmethod
    def create_author(validated_data) -> Author:
        return Author.objects.create(**validated_data)

    @staticmethod
    def create_publisher(validated_data) -> Publisher:
        return Publisher.objects.create(**validated_data)
