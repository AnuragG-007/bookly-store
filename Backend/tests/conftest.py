import uuid
from datetime import timedelta
from decimal import Decimal
import pytest

from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient

from apps.users.models import SellerProfile, UserProfile
from apps.books.models import Category, Author, Publisher, Book
from apps.cart.models import Cart, CartItem
from apps.orders.models import Order, OrderItem
from apps.rentals.models import Rental

User = get_user_model()


# 1. User & Authentication Fixtures

@pytest.fixture
def api_client():
    """Unauthenticated DRF API client."""
    return APIClient()


@pytest.fixture
def customer_user(db):
    """Standard customer user with attached UserProfile."""
    user = User.objects.create_user(
        email="customer@example.com",
        password="Password123!",
        first_name="Jane",
        last_name="Doe",
        role=User.Role.CUSTOMER
    )
    UserProfile.objects.create(
        user=user,
        address="123 Tech Street",
        city="Metropolis",
        state="State",
        postal_code="12345",
        country="Country"
    )
    return user


@pytest.fixture
def seller_user(db):
    """Verified seller user with attached SellerProfile."""
    user = User.objects.create_user(
        email="seller@example.com",
        password="Password123!",
        first_name="Book",
        last_name="Seller",
        role=User.Role.SELLER
    )
    SellerProfile.objects.create(
        user=user,
        store_name="Apex Book Emporium",
        description="Premium rare and academic books seller.",
        verified=True
    )
    return user


@pytest.fixture
def unverified_seller_user(db):
    """Seller user whose profile is not yet approved by admin."""
    user = User.objects.create_user(
        email="pending_seller@example.com",
        password="Password123!",
        first_name="Pending",
        last_name="Seller",
        role=User.Role.CUSTOMER
    )
    SellerProfile.objects.create(
        user=user,
        store_name="Pending Book Nook",
        description="Awaiting admin approval.",
        verified=False
    )
    return user


@pytest.fixture
def admin_user(db):
    """Superuser / Admin instance."""
    return User.objects.create_superuser(
        email="admin@example.com",
        password="AdminPassword123!",
        first_name="System",
        last_name="Admin"
    )


# 2. Authenticated API Client Fixtures

@pytest.fixture
def customer_client(api_client, customer_user):
    """APIClient authenticated as a standard Customer."""
    api_client.force_authenticate(user=customer_user)
    return api_client


@pytest.fixture
def seller_client(api_client, seller_user):
    """APIClient authenticated as an approved Seller."""
    api_client.force_authenticate(user=seller_user)
    return api_client


@pytest.fixture
def admin_client(api_client, admin_user):
    """APIClient authenticated as an Admin."""
    api_client.force_authenticate(user=admin_user)
    return api_client


# 3. Catalog Base Data Fixtures (Books App)

@pytest.fixture
def category(db):
    """Category fixture."""
    return Category.objects.create(
        name="Computer Science",
        description="Algorithms, Artificial Intelligence, and Software Engineering."
    )


@pytest.fixture
def author(db):
    """Author fixture."""
    return Author.objects.create(
        name="Donald Knuth",
        biography="Renowned computer scientist and author."
    )


@pytest.fixture
def publisher(db):
    """Publisher fixture."""
    return Publisher.objects.create(
        name="MIT Press",
        website="https://mitpress.mit.edu"
    )


@pytest.fixture
def sample_book(db, seller_user, category, author, publisher):
    """Standard purchasable and rentable Book fixture."""
    return Book.objects.create(
        seller=seller_user.seller_profile,
        category=category,
        author=author,
        publisher=publisher,
        title="Designing Data-Intensive Applications",
        isbn="9781449373320",
        description="The big ideas behind reliable, scalable, and maintainable systems.",
        price=Decimal("49.99"),
        rental_price=Decimal("9.99"),
        stock_quantity=10,
        condition=Book.Condition.NEW,
        sale_available=True,
        rent_available=True
    )


# 4. Cart Fixtures

@pytest.fixture
def user_cart(db, customer_user):
    """Active Cart for customer user."""
    cart, _ = Cart.objects.get_or_create(user=customer_user)
    return cart


@pytest.fixture
def sample_cart_item(db, user_cart, sample_book):
    """CartItem instance attached to customer user's cart."""
    return CartItem.objects.create(
        cart=user_cart,
        book=sample_book,
        quantity=2
    )


# 5. Order Fixtures

@pytest.fixture
def sample_order(db, customer_user, sample_book):
    """Order with an associated OrderItem."""
    order = Order.objects.create(
        user=customer_user,
        total_amount=Decimal("99.98"),
        status=Order.Status.PENDING,
        payment_status=Order.PaymentStatus.UNPAID
    )
    OrderItem.objects.create(
        order=order,
        book=sample_book,
        quantity=2,
        unit_price=Decimal("49.99"),
        subtotal=Decimal("99.98")
    )
    return order


# 6. Rental Fixtures

@pytest.fixture
def active_rental(db, customer_user, sample_book):
    """Active Rental fixture due in 14 days."""
    return Rental.objects.create(
        user=customer_user,
        book=sample_book,
        return_due_date=timezone.now() + timedelta(days=14),
        rental_fee=Decimal("9.99"),
        status=Rental.Status.ACTIVE
    )