from django.db import transaction
from rest_framework.exceptions import ValidationError, NotFound
from .models import Order, OrderItem
from apps.cart.models import Cart
from apps.books.models import Book


class OrderService:
    @staticmethod
    @transaction.atomic
    def process_checkout(user, shipping_data: dict = None, checkout_key=None) -> Order:
        try:
            cart = Cart.objects.select_for_update().get(user=user)
        except Cart.DoesNotExist:
            if checkout_key:
                completed = Order.objects.filter(user=user, checkout_key=checkout_key).first()
                if completed:
                    return completed
            raise ValidationError("Cannot perform checkout with an empty cart.")

        if checkout_key:
            completed = Order.objects.filter(user=user, checkout_key=checkout_key).first()
            if completed:
                return completed

        cart_items = list(cart.items.select_for_update())
        if not cart_items:
            raise ValidationError("Cannot perform checkout with an empty cart.")
        books = {
            book.pk: book
            for book in Book.objects.select_for_update().filter(
                pk__in=[item.book_id for item in cart_items]
            ).order_by("pk")
        }

        shipping_data = shipping_data or {}
        profile = getattr(user, 'profile', None)

        # 1. Resolve shipping fields (Payload -> Profile Fallback)
        shipping_address = shipping_data.get('shipping_address') or (profile.address if profile else None)
        shipping_city = shipping_data.get('shipping_city') or (profile.city if profile else None)
        shipping_state = shipping_data.get('shipping_state') or (profile.state if profile else None)
        shipping_postal_code = shipping_data.get('shipping_postal_code') or (profile.postal_code if profile else None)
        shipping_country = shipping_data.get('shipping_country') or (profile.country if profile else None)

        # Ensure we have at least a basic shipping address
        if not shipping_address:
            raise ValidationError("Shipping address is required to place an order.")

        # 2. Auto-populate user profile if address was previously blank
        if profile and not profile.address and shipping_address:
            profile.address = shipping_address
            profile.city = shipping_city
            profile.state = shipping_state
            profile.postal_code = shipping_postal_code
            profile.country = shipping_country
            profile.save(update_fields=['address', 'city', 'state', 'postal_code', 'country'])

        total_amount = 0
        order_items_to_create = []
        books_to_update = []

        # Validate stock & calculate price snapshots
        for item in cart_items:
            book = books[item.book_id]
            
            if not book.sale_available:
                raise ValidationError(f"The book '{book.title}' is currently not available for purchase.")
                
            if book.stock_quantity < item.quantity:
                raise ValidationError(
                    f"Insufficient stock for '{book.title}'. Requested: {item.quantity}, Available: {book.stock_quantity}."
                )

            subtotal = book.price * item.quantity
            total_amount += subtotal

            order_items_to_create.append({
                'book': book,
                'quantity': item.quantity,
                'unit_price': book.price,
                'subtotal': subtotal
            })

            book.stock_quantity -= item.quantity
            books_to_update.append(book)

        # 3. Create the Order header with shipping address snapshot
        order = Order.objects.create(
            user=user,
            checkout_key=checkout_key,
            total_amount=total_amount,
            status=Order.Status.CONFIRMED,
            payment_status=Order.PaymentStatus.UNPAID,
            shipping_address=shipping_address,
            shipping_city=shipping_city,
            shipping_state=shipping_state,
            shipping_postal_code=shipping_postal_code,
            shipping_country=shipping_country
        )

        # 4. Bulk create OrderItems
        items_instances = [
            OrderItem(
                order=order,
                book=item['book'],
                quantity=item['quantity'],
                unit_price=item['unit_price'],
                subtotal=item['subtotal']
            )
            for item in order_items_to_create
        ]
        OrderItem.objects.bulk_create(items_instances)

        # 5. Bulk update stock for all affected books
        Book.objects.bulk_update(books_to_update, ['stock_quantity'])

        # Clear cart items after successful order creation
        cart.items.all().delete()

        return order

    @staticmethod
    @transaction.atomic
    def update_order_status(order_id: str, new_status: str) -> Order:
        if new_status not in Order.Status.values:
            raise ValidationError(f"Invalid status '{new_status}'. Allowed choices: {Order.Status.values}")

        try:
            order = Order.objects.select_for_update().get(id=order_id)
        except Order.DoesNotExist:
            raise NotFound("Order not found.")

        order.status = new_status
        order.save(update_fields=['status'])
        return order
