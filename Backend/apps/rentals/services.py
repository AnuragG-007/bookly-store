from datetime import timedelta
from django.utils import timezone
from django.db import transaction
from rest_framework.exceptions import ValidationError, NotFound
from .models import Rental
from apps.books.models import Book


class RentalService:
    @staticmethod
    @transaction.atomic
    def create_rental(user, book_id: str, rental_days: int = 14) -> Rental:
        try:
            book = Book.objects.select_for_update().get(id=book_id)
        except Book.DoesNotExist:
            raise NotFound("Book not found.")

        if not book.rent_available:
            raise ValidationError("This book is not available for renting.")

        if book.stock_quantity < 1:
            raise ValidationError("Book is out of stock.")

        # Decrement inventory upon renting
        book.stock_quantity -= 1
        book.save(update_fields=['stock_quantity'])

        now = timezone.now()
        return_due_date = now + timedelta(days=rental_days)

        # Calculate fee if model has a rental price attribute on book
        rental_fee = getattr(book, 'rental_price', 0) * rental_days if hasattr(book, 'rental_price') else 0

        rental = Rental.objects.create(
            user=user,
            book=book,
            return_due_date=return_due_date,
            rental_fee=rental_fee,
            status=Rental.Status.ACTIVE
        )
        return rental

    @staticmethod
    @transaction.atomic
    def process_return(rental_id: str, user=None) -> Rental:
        try:
            queryset = Rental.objects.select_for_update().select_related('book')
            if user and not (user.is_staff or getattr(user, 'role', None) == 'ADMIN'):
                queryset = queryset.filter(user=user)
            rental = queryset.get(id=rental_id)
        except Rental.DoesNotExist:
            raise NotFound("Rental record not found.")

        if rental.status == Rental.Status.RETURNED:
            raise ValidationError("This rental has already been returned.")

        # Restore inventory
        book = rental.book
        book.stock_quantity += 1
        book.save(update_fields=['stock_quantity'])

        rental.returned_at = timezone.now()
        rental.status = Rental.Status.RETURNED
        rental.save(update_fields=['returned_at', 'status'])

        return rental

    @staticmethod
    def sync_overdue_rentals():
        now = timezone.now()
        overdue_rentals = Rental.objects.filter(
            status=Rental.Status.ACTIVE,
            return_due_date__lt=now
        )
        updated_count = overdue_rentals.update(status=Rental.Status.OVERDUE)
        return updated_count