import pytest
import uuid
from decimal import Decimal
from rest_framework import status
from apps.books.models import Category, Author, Publisher, Book


# 1. Category Endpoint Tests (/api/v1/books/categories/)

@pytest.mark.django_db
def test_list_categories(api_client, category):
    """Tests GET /api/v1/books/categories/."""
    response = api_client.get("/api/v1/books/categories/")
    assert response.status_code == status.HTTP_200_OK
    if isinstance(response.data, list):
        results = response.data
    else:
        results = response.data.get("results", [])
    assert len(results) >= 1
    assert results[0]["name"] == category.name


@pytest.mark.django_db
def test_create_category_as_seller(seller_client):
    """Tests POST /api/v1/books/categories/."""
    payload = {
        "name": "Science Fiction",
        "description": "Futuristic science and technology themes."
    }
    response = seller_client.post("/api/v1/books/categories/", data=payload, format="json")
    assert response.status_code == status.HTTP_201_CREATED
    assert Category.objects.filter(name="Science Fiction").exists()


@pytest.mark.django_db
def test_update_category_patch(seller_client, category):
    """Tests PATCH /api/v1/books/categories/{id}/."""
    payload = {"description": "Updated category description."}
    response = seller_client.patch(f"/api/v1/books/categories/{category.id}/", data=payload, format="json")
    assert response.status_code == status.HTTP_200_OK
    category.refresh_from_db()
    assert category.description == "Updated category description."


@pytest.mark.django_db
def test_delete_category_as_admin(admin_client, category):
    """Tests DELETE /api/v1/books/categories/{id}/."""
    response = admin_client.delete(f"/api/v1/books/categories/{category.id}/")
    assert response.status_code == status.HTTP_204_NO_CONTENT
    assert not Category.objects.filter(id=category.id).exists()


# 2. Author & Publisher Endpoint Tests

@pytest.mark.django_db
def test_create_and_get_author(seller_client):
    """Tests POST and GET for /api/v1/books/authors/."""
    payload = {"name": "Robert C. Martin", "biography": "Uncle Bob."}
    create_res = seller_client.post("/api/v1/books/authors/", data=payload, format="json")
    assert create_res.status_code == status.HTTP_201_CREATED
    
    author_id = create_res.data["id"]
    get_res = seller_client.get(f"/api/v1/books/authors/{author_id}/")
    assert get_res.status_code == status.HTTP_200_OK
    assert get_res.data["name"] == "Robert C. Martin"


@pytest.mark.django_db
def test_create_and_get_publisher(seller_client):
    """Tests POST and GET for /api/v1/books/publishers/."""
    payload = {"name": "Prentice Hall", "website": "https://prenticehall.com"}
    create_res = seller_client.post("/api/v1/books/publishers/", data=payload, format="json")
    assert create_res.status_code == status.HTTP_201_CREATED
    
    publisher_id = create_res.data["id"]
    get_res = seller_client.get(f"/api/v1/books/publishers/{publisher_id}/")
    assert get_res.status_code == status.HTTP_200_OK
    assert get_res.data["name"] == "Prentice Hall"


# 3. Book Endpoint Validation & Creation Tests (/api/v1/books/)

@pytest.mark.django_db
def test_list_books(api_client, sample_book):
    """Tests GET /api/v1/books/ returning nested serialized fields."""
    response = api_client.get("/api/v1/books/")
    assert response.status_code == status.HTTP_200_OK
    if isinstance(response.data, list):
        results = response.data
    else:
        results = response.data.get("results", [])
    assert len(results) >= 1
    
    # Assert BookDetailSerializer structure
    first_book = results[0]
    assert "category" in first_book and isinstance(first_book["category"], dict)
    assert "author" in first_book and isinstance(first_book["author"], dict)
    assert "publisher" in first_book and isinstance(first_book["publisher"], dict)
    assert "seller" in first_book and isinstance(first_book["seller"], dict)


@pytest.mark.django_db
def test_create_book_success(seller_client, category, author, publisher):
    """Tests POST /api/v1/books/ with BookCreateUpdateSerializer foreign keys."""
    payload = {
        "category_id": str(category.id),
        "author_id": str(author.id),
        "publisher_id": str(publisher.id),
        "title": "Clean Code",
        "isbn": "9780132350884",
        "description": "A Handbook of Agile Software Craftsmanship.",
        "price": "39.99",
        "rental_price": "8.99",
        "stock_quantity": 15,
        "condition": Book.Condition.NEW,
        "sale_available": True,
        "rent_available": True
    }
    response = seller_client.post("/api/v1/books/", data=payload, format="json")
    assert response.status_code == status.HTTP_201_CREATED
    assert Book.objects.filter(isbn="9780132350884").exists()


@pytest.mark.django_db
def test_create_book_invalid_isbn_fails(seller_client, category, author, publisher):
    """Verifies ISBN validation error when clean ISBN length is not 10 or 13."""
    payload = {
        "category_id": str(category.id),
        "author_id": str(author.id),
        "publisher_id": str(publisher.id),
        "title": "Invalid ISBN Book",
        "isbn": "12345",  # Invalid length
        "description": "Test description",
        "price": "19.99",
        "rental_price": "5.99",
        "stock_quantity": 5
    }
    response = seller_client.post("/api/v1/books/", data=payload, format="json")
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "ISBN must be either 10 or 13 digits long." in str(response.data)


@pytest.mark.django_db
def test_create_book_negative_values_fail(seller_client, category, author, publisher):
    """Verifies custom field validators for negative price, rental_price, and stock_quantity."""
    payload = {
        "category_id": str(category.id),
        "author_id": str(author.id),
        "publisher_id": str(publisher.id),
        "title": "Negative Price Book",
        "isbn": "9781111111111",
        "description": "Test description",
        "price": "-10.00",
        "rental_price": "-2.00",
        "stock_quantity": -5
    }
    response = seller_client.post("/api/v1/books/", data=payload, format="json")
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "price" in response.data
    assert "rental_price" in response.data
    assert "stock_quantity" in response.data


# 4. Book Update and Delete Operations

@pytest.mark.django_db
def test_update_book_patch(seller_client, sample_book):
    """Tests PATCH /api/v1/books/{id}/ to update price and stock."""
    payload = {
        "price": "54.99",
        "stock_quantity": 20
    }
    response = seller_client.patch(f"/api/v1/books/{sample_book.id}/", data=payload, format="json")
    assert response.status_code == status.HTTP_200_OK
    
    sample_book.refresh_from_db()
    assert sample_book.price == Decimal("54.99")
    assert sample_book.stock_quantity == 20


@pytest.mark.django_db
def test_delete_book(seller_client, sample_book):
    """Tests DELETE /api/v1/books/{id}/."""
    response = seller_client.delete(f"/api/v1/books/{sample_book.id}/")
    assert response.status_code == status.HTTP_204_NO_CONTENT
    assert not Book.objects.filter(id=sample_book.id).exists()


@pytest.mark.django_db
def test_seller_cannot_overwrite_changed_stock_or_delete_rental_history(seller_client, sample_book, active_rental):
    url = f"/api/v1/books/{sample_book.id}/"
    original_stock = sample_book.stock_quantity
    response = seller_client.patch(
        url,
        data={"stock_quantity": original_stock + 2, "expected_stock_quantity": original_stock + 1},
        format="json",
    )
    assert response.status_code == 400
    sample_book.refresh_from_db()
    assert sample_book.stock_quantity == original_stock
    assert seller_client.delete(url).status_code == 400
    assert Book.objects.filter(pk=sample_book.pk).exists()
