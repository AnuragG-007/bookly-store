import pytest
from decimal import Decimal
from rest_framework import status
from apps.rentals.models import Rental


# 1. Rental Creation Tests (/api/v1/rentals/)

@pytest.mark.django_db
def test_create_rental_success(customer_client, sample_book):
    """Tests POST /api/v1/rentals/ creates a rental successfully."""
    sample_book.rent_available = True
    sample_book.stock_quantity = 5
    sample_book.save()

    payload = {
        "book_id": str(sample_book.id),
        "rental_days": 14
    }
    response = customer_client.post("/api/v1/rentals/", data=payload, format="json")

    assert response.status_code in [status.HTTP_201_CREATED, status.HTTP_200_OK]
    assert response.data["user_email"] == "customer@example.com"
    assert response.data["book"]["id"] == str(sample_book.id)
    assert "rental_date" in response.data
    assert "return_due_date" in response.data


@pytest.mark.django_db
def test_create_rental_invalid_days_fails(customer_client, sample_book):
    """Verifies rental creation fails when rental_days is out of allowed range (1-180)."""
    sample_book.rent_available = True
    sample_book.stock_quantity = 5
    sample_book.save()

    # Days exceeding max_value 180
    payload = {
        "book_id": str(sample_book.id),
        "rental_days": 200
    }
    response = customer_client.post("/api/v1/rentals/", data=payload, format="json")
    assert response.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
def test_create_rental_non_existent_book_fails(customer_client):
    """Verifies rental fails with 400 when book_id does not exist."""
    payload = {
        "book_id": "00000000-0000-0000-0000-000000000000",
        "rental_days": 7
    }
    response = customer_client.post("/api/v1/rentals/", data=payload, format="json")
    assert response.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
def test_create_rental_not_available_for_rent_fails(customer_client, sample_book):
    """Verifies rental creation fails when rent_available is False."""
    sample_book.rent_available = False
    sample_book.stock_quantity = 5
    sample_book.save()

    payload = {
        "book_id": str(sample_book.id),
        "rental_days": 7
    }
    response = customer_client.post("/api/v1/rentals/", data=payload, format="json")
    assert response.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
def test_create_rental_out_of_stock_fails(customer_client, sample_book):
    """Verifies rental creation fails when book is out of stock."""
    sample_book.rent_available = True
    sample_book.stock_quantity = 0
    sample_book.save()

    payload = {
        "book_id": str(sample_book.id),
        "rental_days": 7
    }
    response = customer_client.post("/api/v1/rentals/", data=payload, format="json")
    assert response.status_code == status.HTTP_400_BAD_REQUEST


# 2. Rental Retrieval & Listing Tests

@pytest.mark.django_db
def test_list_user_rentals(customer_client, sample_book):
    """Tests GET /api/v1/rentals/ returns list of user active/past rentals."""
    sample_book.rent_available = True
    sample_book.stock_quantity = 5
    sample_book.save()

    # Create rental
    customer_client.post(
        "/api/v1/rentals/",
        data={"book_id": str(sample_book.id), "rental_days": 7},
        format="json"
    )

    response = customer_client.get("/api/v1/rentals/")
    assert response.status_code == status.HTTP_200_OK

    results = response.data["results"] if isinstance(response.data, dict) else response.data
    assert len(results) >= 1
    assert "book" in results[0]
    assert "rental_date" in results[0]
    assert "return_due_date" in results[0]
    assert "user_email" in results[0]


@pytest.mark.django_db
def test_get_rental_detail(customer_client, sample_book):
    """Tests GET /api/v1/rentals/{id}/ returns details for a specific rental."""
    sample_book.rent_available = True
    sample_book.stock_quantity = 5
    sample_book.save()

    create_res = customer_client.post(
        "/api/v1/rentals/",
        data={"book_id": str(sample_book.id), "rental_days": 14},
        format="json"
    )
    rental_id = create_res.data["id"]

    response = customer_client.get(f"/api/v1/rentals/{rental_id}/")
    assert response.status_code == status.HTTP_200_OK
    assert response.data["id"] == rental_id
    assert response.data["book"]["id"] == str(sample_book.id)


# 3. Rental Return / Action Tests

@pytest.mark.django_db
def test_return_needs_seller_confirmation_and_restocks_once(customer_client, seller_user, sample_book):
    sample_book.rent_available = True
    sample_book.stock_quantity = 5
    sample_book.save()

    create_res = customer_client.post(
        "/api/v1/rentals/",
        data={"book_id": str(sample_book.id), "rental_days": 7},
        format="json"
    )
    rental_id = create_res.data["id"]

    response = customer_client.post(f"/api/v1/rentals/{rental_id}/return/", format="json")
    assert response.status_code == status.HTTP_200_OK
    assert response.data["return_requested_at"] is not None
    assert response.data["returned_at"] is None
    sample_book.refresh_from_db()
    assert sample_book.stock_quantity == 4

    confirm_url = f"/api/v1/rentals/{rental_id}/confirm-return/"
    denied = customer_client.post(confirm_url, format="json")
    assert denied.status_code == status.HTTP_404_NOT_FOUND
    customer_client.force_authenticate(user=seller_user)
    queue = customer_client.get("/api/v1/rentals/store/")
    assert [rental["id"] for rental in queue.data] == [rental_id]
    for _ in range(2):
        receipt = customer_client.post(confirm_url, format="json")
        assert receipt.status_code == status.HTTP_200_OK
        assert receipt.data["returned_at"] is not None
    assert customer_client.get("/api/v1/rentals/store/").data == []
    sample_book.refresh_from_db()
    assert sample_book.stock_quantity == 5
