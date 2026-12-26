import pytest
import uuid
from decimal import Decimal
from rest_framework import status
from apps.cart.models import Cart, CartItem


# 1. Cart Management Tests (/api/v1/cart/)

@pytest.mark.django_db
def test_get_user_cart(customer_client):
    """Tests GET /api/v1/cart/ to retrieve or initialize user cart."""
    response = customer_client.get("/api/v1/cart/")
    
    assert response.status_code == status.HTTP_200_OK
    assert "items" in response.data
    assert response.data["total_price"] == "0.00" or response.data["total_price"] == 0
    assert response.data["total_items"] == 0


@pytest.mark.django_db
def test_add_item_to_cart_success(customer_client, sample_book):
    """Tests POST /api/v1/cart/items/ with valid book and stock."""
    payload = {
        "book_id": str(sample_book.id),
        "quantity": 2
    }
    response = customer_client.post("/api/v1/cart/items/", data=payload, format="json")
    
    assert response.status_code == status.HTTP_201_CREATED
    assert response.data["quantity"] == 2
    assert response.data["book"]["id"] == str(sample_book.id)


# 2. Cart Validation Tests

@pytest.mark.django_db
def test_add_item_zero_or_negative_quantity_fails(customer_client, sample_book):
    """Verifies validate_quantity fails when quantity <= 0."""
    payload = {
        "book_id": str(sample_book.id),
        "quantity": 0
    }
    response = customer_client.post("/api/v1/cart/items/", data=payload, format="json")
    
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "Quantity must be greater than zero." in str(response.data)


@pytest.mark.django_db
def test_add_item_non_existent_book_fails(customer_client):
    """Verifies validate fails when book_id does not exist."""
    payload = {
        "book_id": str(uuid.uuid4()),
        "quantity": 1
    }
    response = customer_client.post("/api/v1/cart/items/", data=payload, format="json")
    
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "Book not found." in str(response.data)


@pytest.mark.django_db
def test_add_item_not_available_for_sale_fails(customer_client, sample_book):
    """Verifies validate fails when book.sale_available is False."""
    sample_book.sale_available = False
    sample_book.save()

    payload = {
        "book_id": str(sample_book.id),
        "quantity": 1
    }
    response = customer_client.post("/api/v1/cart/items/", data=payload, format="json")
    
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "This book is not available for purchase." in str(response.data)


@pytest.mark.django_db
def test_add_item_exceeds_stock_quantity_fails(customer_client, sample_book):
    """Verifies validate fails when requested quantity exceeds stock_quantity."""
    sample_book.stock_quantity = 3
    sample_book.save()

    payload = {
        "book_id": str(sample_book.id),
        "quantity": 5
    }
    response = customer_client.post("/api/v1/cart/items/", data=payload, format="json")
    
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "Only 3 unit(s) available in stock." in str(response.data)


# 3. Cart Calculations & Item Modification

@pytest.mark.django_db
def test_cart_totals_calculation(customer_client, sample_book):
    """Tests total_price and total_items calculation in CartSerializer."""
    sample_book.price = Decimal("20.00")
    sample_book.stock_quantity = 10
    sample_book.save()

    # Add item
    payload = {"book_id": str(sample_book.id), "quantity": 3}
    customer_client.post("/api/v1/cart/items/", data=payload, format="json")

    # Fetch updated cart
    response = customer_client.get("/api/v1/cart/")
    assert response.status_code == status.HTTP_200_OK
    assert response.data["total_items"] == 3
    assert Decimal(str(response.data["total_price"])) == Decimal("60.00")


@pytest.mark.django_db
def test_update_cart_item_quantity(customer_client, sample_book):
    """Tests updating cart item quantity via PATCH /api/v1/cart/items/{id}/."""
    sample_book.stock_quantity = 10
    sample_book.save()

    # Create item
    add_res = customer_client.post(
        "/api/v1/cart/items/",
        data={"book_id": str(sample_book.id), "quantity": 1},
        format="json"
    )
    item_id = add_res.data["id"]

    # Update item quantity
    patch_res = customer_client.patch(
        f"/api/v1/cart/items/{item_id}/",
        data={"book_id": str(sample_book.id), "quantity": 4},
        format="json"
    )
    assert patch_res.status_code == status.HTTP_200_OK
    assert patch_res.data["quantity"] == 4


@pytest.mark.django_db
def test_delete_cart_item(customer_client, sample_book):
    """Tests DELETE /api/v1/cart/items/{id}/."""
    add_res = customer_client.post(
        "/api/v1/cart/items/",
        data={"book_id": str(sample_book.id), "quantity": 1},
        format="json"
    )
    item_id = add_res.data["id"]

    delete_res = customer_client.delete(f"/api/v1/cart/items/{item_id}/")
    assert delete_res.status_code == status.HTTP_204_NO_CONTENT
    assert not CartItem.objects.filter(id=item_id).exists()

@pytest.mark.django_db
def test_cart_quantity_rejects_text_without_modifying_line(customer_client, sample_book):
    line = customer_client.post("/api/v1/cart/items/", {"book_id": str(sample_book.id), "quantity": 1}, format="json")
    assert line.status_code == 201
    response = customer_client.patch(f"/api/v1/cart/items/{line.data['id']}/", {"quantity": "many"}, format="json")
    assert response.status_code == 400
    assert customer_client.get("/api/v1/cart/").data["items"][0]["quantity"] == 1
