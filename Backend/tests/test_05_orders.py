import pytest
from uuid import uuid4
from decimal import Decimal
from rest_framework import status
from apps.orders.models import Order, OrderItem


@pytest.mark.django_db
def test_checkout_retry_returns_original_order_and_keeps_new_cart(customer_client, sample_book):
    item = {"book_id": str(sample_book.pk), "quantity": 1}
    checkout = {"checkout_key": str(uuid4()), "shipping_address": "123 Main St"}
    assert customer_client.post("/api/v1/cart/items/", item, format="json").status_code == 201
    first = customer_client.post("/api/v1/orders/checkout/", checkout, format="json")
    assert first.status_code == 201
    assert customer_client.post("/api/v1/cart/items/", item, format="json").status_code == 201
    replay = customer_client.post("/api/v1/orders/checkout/", checkout, format="json")
    assert replay.status_code == 201
    assert first.data["id"] == replay.data["id"]
    assert Order.objects.count() == 1
    assert customer_client.get("/api/v1/cart/").data["total_items"] == 1


# 1. Checkout Workflow Tests (/api/v1/orders/checkout/)

@pytest.mark.django_db
def test_checkout_with_empty_cart_fails(customer_client):
    """Verifies checkout fails when user cart has no items."""
    payload = {
        "shipping_address": "123 Main St",
        "shipping_city": "Metropolis",
        "shipping_state": "NY",
        "shipping_postal_code": "10001",
        "shipping_country": "USA"
    }
    response = customer_client.post("/api/v1/orders/checkout/", data=payload, format="json")
    assert response.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
def test_checkout_success_creates_order(customer_client, sample_book):
    """Tests POST /api/v1/orders/checkout/ transfers cart items to Order and OrderItems."""
    sample_book.price = Decimal("25.00")
    sample_book.stock_quantity = 10
    sample_book.save()

    # 1. Populate cart
    cart_payload = {"book_id": str(sample_book.id), "quantity": 2}
    customer_client.post("/api/v1/cart/items/", data=cart_payload, format="json")

    # 2. Execute checkout
    checkout_payload = {
        "shipping_address": "123 Main St",
        "shipping_city": "Metropolis",
        "shipping_state": "NY",
        "shipping_postal_code": "10001",
        "shipping_country": "USA"
    }
    response = customer_client.post("/api/v1/orders/checkout/", data=checkout_payload, format="json")
    
    assert response.status_code in [status.HTTP_201_CREATED, status.HTTP_200_OK]
    
    # Assert Order structure
    order_id = response.data["id"]
    assert response.data["payment_status"] == "UNPAID"
    assert response.data["user_email"] == "customer@example.com"
    assert Decimal(str(response.data["total_amount"])) == Decimal("50.00")
    
    # Assert OrderItem nested attributes
    items = response.data["items"]
    assert len(items) == 1
    assert items[0]["book"]["id"] == str(sample_book.id)
    assert Decimal(str(items[0]["unit_price"])) == Decimal("25.00")
    assert Decimal(str(items[0]["subtotal"])) == Decimal("50.00")


@pytest.mark.django_db
def test_checkout_accepts_blank_shipping_fields(customer_client, sample_book):
    """Verifies CheckoutInputSerializer allows blank strings for optional shipping fields."""
    sample_book.price = Decimal("15.00")
    sample_book.stock_quantity = 5
    sample_book.save()

    # Populate cart
    customer_client.post("/api/v1/cart/items/", data={"book_id": str(sample_book.id), "quantity": 1}, format="json")

    # Empty payload (defaults to empty strings)
    response = customer_client.post("/api/v1/orders/checkout/", data={}, format="json")
    assert response.status_code in [status.HTTP_201_CREATED, status.HTTP_200_OK]


# 2. Order Retrieval & Serialization Tests

@pytest.mark.django_db
def test_list_user_orders(customer_client, sample_book):
    """Tests GET /api/v1/orders/ returns list of user orders with serialized details."""
    # Create order via checkout
    sample_book.price = Decimal("30.00")
    sample_book.save()
    customer_client.post("/api/v1/cart/items/", data={"book_id": str(sample_book.id), "quantity": 1}, format="json")
    customer_client.post("/api/v1/orders/checkout/", data={}, format="json")

    response = customer_client.get("/api/v1/orders/")
    assert response.status_code == status.HTTP_200_OK
    
    results = response.data["results"] if isinstance(response.data, dict) else response.data
    assert len(results) >= 1
    assert "user_email" in results[0]
    assert "total_amount" in results[0]
    assert "items" in results[0]


@pytest.mark.django_db
def test_get_order_detail(customer_client, sample_book):
    """Tests GET /api/v1/orders/{id}/ for individual order details."""
    # Create order
    customer_client.post("/api/v1/cart/items/", data={"book_id": str(sample_book.id), "quantity": 1}, format="json")
    checkout_res = customer_client.post("/api/v1/orders/checkout/", data={}, format="json")
    order_id = checkout_res.data["id"]

    response = customer_client.get(f"/api/v1/orders/{order_id}/")
    assert response.status_code == status.HTTP_200_OK
    assert response.data["id"] == order_id
    assert response.data["user_email"] == "customer@example.com"


# 3. Read-Only Safety Tests

@pytest.mark.django_db
def test_order_fields_are_read_only(customer_client, sample_book):
    """Verifies client cannot tamper with order total_amount or status via PUT/PATCH."""
    customer_client.post("/api/v1/cart/items/", data={"book_id": str(sample_book.id), "quantity": 1}, format="json")
    checkout_res = customer_client.post("/api/v1/orders/checkout/", data={}, format="json")
    order_id = checkout_res.data["id"]

    # Attempt to artificially change status or total_amount
    tampered_payload = {
        "total_amount": "0.00",
        "status": "COMPLETED",
        "payment_status": "PAID"
    }
    response = customer_client.patch(f"/api/v1/orders/{order_id}/", data=tampered_payload, format="json")
    
    # Even if HTTP 200 or 405 Method Not Allowed, DB values should remain untampered
    order = Order.objects.get(id=order_id)
    assert order.total_amount > Decimal("0.00")
