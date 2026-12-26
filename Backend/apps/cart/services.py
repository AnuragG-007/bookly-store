from django.db import transaction
from rest_framework.exceptions import ValidationError, NotFound
from .models import Cart, CartItem
from apps.books.models import Book


class CartService:
    @staticmethod
    def get_or_create_cart(user) -> Cart:
        cart, _ = Cart.objects.get_or_create(user=user)
        return cart

    @staticmethod
    @transaction.atomic
    def add_item_to_cart(user, book_id: str, quantity: int = 1) -> CartItem:
        cart = CartService.get_or_create_cart(user)

        try:
            book = Book.objects.select_for_update().get(id=book_id)
        except Book.DoesNotExist:
            raise NotFound("Book not found.")

        if not book.sale_available:
            raise ValidationError("This book is not available for purchase.")

        if quantity < 1 or quantity > book.stock_quantity:
            raise ValidationError("Requested quantity exceeds stock or is below one.")

        cart_item, created = CartItem.objects.select_for_update().get_or_create(
            cart=cart,
            book=book,
            defaults={'quantity': quantity}
        )

        if not created:
            new_quantity = cart_item.quantity + quantity
            if book.stock_quantity < new_quantity:
                raise ValidationError(f"Cannot add {quantity} more. Stock limit reached ({book.stock_quantity}).")
            cart_item.quantity = new_quantity
            cart_item.save(update_fields=['quantity'])

        return cart_item

    @staticmethod
    @transaction.atomic
    def update_item_quantity(user, item_id: str, quantity: int) -> CartItem:
        if quantity <= 0:
            raise ValidationError("Quantity must be at least 1.")

        try:
            cart_item = CartItem.objects.select_for_update().get(id=item_id, cart__user=user)
        except CartItem.DoesNotExist:
            raise NotFound("Cart item not found.")

        if cart_item.book.stock_quantity < quantity:
            raise ValidationError(f"Requested quantity exceeds available stock ({cart_item.book.stock_quantity}).")

        cart_item.quantity = quantity
        cart_item.save(update_fields=['quantity'])
        return cart_item

    @staticmethod
    @transaction.atomic
    def remove_item_from_cart(user, item_id: str):
        try:
            cart_item = CartItem.objects.get(id=item_id, cart__user=user)
            cart_item.delete()
        except CartItem.DoesNotExist:
            raise NotFound("Cart item not found.")