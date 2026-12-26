from decimal import Decimal
import json
from pathlib import Path
from secrets import token_urlsafe

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import connection, transaction

from apps.books.models import Author, Book, Category, Publisher
from apps.users.models import SellerProfile, User, UserProfile


# Edition ISBNs identify the listings. Prices, descriptions and stock are sample data.
BOOKS = (
    ("9780141439518", "Pride and Prejudice", "Jane Austen", "Classics", "Penguin Classics", "12.00",
     "A sharp comedy of manners about first impressions, family expectations, and falling in love."),
    ("9780141441146", "Jane Eyre", "Charlotte Brontë", "Classics", "Penguin Classics", "13.00",
     "A young governess makes her own way in a world that asks her to settle for less."),
    ("9780141439471", "Frankenstein", "Mary Shelley", "Gothic", "Penguin Classics", "11.00",
     "A scientist brings a creature to life and must face the consequences of abandoning it."),
    ("9780141439846", "Dracula", "Bram Stoker", "Gothic", "Penguin Classics", "12.50",
     "Letters and journals trace a group of friends as they confront a count with an unsettling appetite."),
    ("9780451524935", "1984", "George Orwell", "Science Fiction", "Signet", "14.00",
     "A clerk in a surveillance state risks everything to hold on to a private life."),
    ("9780441172719", "Dune", "Frank Herbert", "Science Fiction", "Ace", "18.00",
     "A young heir travels to a desert planet where control of a rare spice shapes an empire."),
    ("9780547928227", "The Hobbit", "J. R. R. Tolkien", "Fantasy", "Mariner Books", "16.00",
     "A reluctant adventurer leaves home with a band of dwarves to reclaim a treasure from a dragon."),
    ("9780141439761", "Alice's Adventures in Wonderland and Through the Looking-Glass", "Lewis Carroll", "Fantasy", "Penguin Classics", "12.00",
     "Two journeys through dreamlike worlds where language, logic, and good manners take unexpected turns."),
    ("9780743273565", "The Great Gatsby", "F. Scott Fitzgerald", "Classics", "Scribner", "14.00",
     "A new arrival on Long Island watches a wealthy neighbor try to recover a lost love."),
    ("9780147514011", "Little Women", "Louisa May Alcott", "Classics", "Puffin Books", "15.00",
     "Four sisters grow up together during the American Civil War and imagine different lives for themselves."),
)

SELLER_EMAIL = "catalog@demo.bookhub.example"
STORE_NAME = "BookHub Demo Books"


def find_reference(model, name):
    # Author and publisher names are not unique in the existing schema.
    record = model.objects.filter(name=name).order_by("pk").first()
    return record if record else model.objects.create(name=name)


class Command(BaseCommand):
    help = "Add ten demo listings without changing existing titles. Optionally create local demo logins."

    def add_arguments(self, parser):
        parser.add_argument(
            "--credentials-file", type=Path, help="Create demo logins and save their new passwords here."
        )
        parser.add_argument(
            "--storefront-users", action="store_true", help="Create only customer and seller logins on the hosted database."
        )

    @transaction.atomic
    def handle(self, *args, **options):
        credentials_file = options["credentials_file"]
        storefront_users = options["storefront_users"]
        if storefront_users and not credentials_file:
            raise CommandError("--storefront-users requires --credentials-file.")
        if credentials_file and not storefront_users and (connection.vendor != "sqlite" or not settings.DEBUG):
            raise CommandError("The demo admin account requires local SQLite with DJANGO_DEBUG=True.")

        seller, _ = User.objects.get_or_create(
            email=SELLER_EMAIL,
            defaults={"first_name": "Demo", "last_name": "Seller", "role": User.Role.SELLER, "is_active": False},
        )
        if seller.role != User.Role.SELLER or seller.is_staff or seller.is_superuser:
            raise CommandError("The reserved demo seller address is already in use by a different account.")
        if not seller.password:
            seller.set_unusable_password()
            seller.save(update_fields=["password"])
        profile, _ = SellerProfile.objects.get_or_create(
            user=seller, defaults={"store_name": STORE_NAME, "verified": False}
        )

        created = 0
        for isbn, title, author, genre, publisher, price, description in BOOKS:
            if Book.objects.filter(isbn=isbn).exists():
                continue
            _, added = Book.objects.get_or_create(
                isbn=isbn,
                defaults={
                    "seller": profile,
                    "author": find_reference(Author, author),
                    "category": find_reference(Category, genre),
                    "publisher": find_reference(Publisher, publisher),
                    "title": title,
                    "description": description,
                    "price": Decimal(price),
                    "rental_price": Decimal("1.50"),
                    "stock_quantity": 8,
                },
            )
            created += int(added)

        if credentials_file:
            credentials = {}
            self.enable_demo_login(seller, credentials)
            roles = (User.Role.CUSTOMER,) if storefront_users else (User.Role.CUSTOMER, User.Role.ADMIN)
            for role in roles:
                email = f"{role.lower()}@demo.bookhub.example"
                user, added = User.objects.get_or_create(
                    email=email,
                    defaults={"first_name": "Demo", "last_name": role.label, "role": role},
                )
                if added:
                    self.enable_demo_login(user, credentials)
            if credentials:
                try:
                    with credentials_file.open("x", encoding="utf-8") as output:
                        json.dump(credentials, output, indent=2)
                except FileExistsError as error:
                    raise CommandError("Choose a new credentials file path.") from error
            self.stdout.write(f"Created {len(credentials)} demo logins.")

        self.stdout.write(self.style.SUCCESS(f"Created {created} demo listings. Existing listings were preserved."))

    @staticmethod
    def enable_demo_login(user, credentials):
        if user.has_usable_password() and user.password:
            return
        password = token_urlsafe(24)
        user.set_password(password)
        user.is_active = True
        user.save(update_fields=["password", "is_active"])
        UserProfile.objects.get_or_create(user=user)
        credentials[user.role] = {"email": user.email, "password": password}
