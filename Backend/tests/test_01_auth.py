import pytest
from rest_framework import status
from django.contrib.auth import get_user_model
from apps.users.models import SellerProfile, UserProfile

User = get_user_model()


# 1. User Registration Tests (/api/v1/auth/register/)

@pytest.mark.django_db
def test_register_customer_success(api_client):
    """Tests successful customer registration with automatic UserProfile creation."""
    payload = {
        "email": "newcustomer@example.com",
        "password": "StrongPassword123!",
        "first_name": "Alice",
        "last_name": "Smith",
        "phone_number": "+1234567890",
        "role": User.Role.CUSTOMER
    }
    response = api_client.post("/api/v1/auth/register/", data=payload, format="json")
    
    assert response.status_code == status.HTTP_201_CREATED
    assert response.data["email"] == payload["email"]
    assert response.data["role"] == User.Role.CUSTOMER

    # Database state verification
    user = User.objects.get(email=payload["email"])
    assert user.first_name == "Alice"
    assert UserProfile.objects.filter(user=user).exists()


@pytest.mark.django_db
def test_register_admin_role_prohibited(api_client):
    """Verifies direct registration with ADMIN role is rejected by RegisterSerializer."""
    payload = {
        "email": "hacker_admin@example.com",
        "password": "StrongPassword123!",
        "first_name": "Evil",
        "last_name": "Admin",
        "role": User.Role.ADMIN
    }
    response = api_client.post("/api/v1/auth/register/", data=payload, format="json")
    
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "Cannot register directly as an ADMIN account." in str(response.data)


@pytest.mark.django_db
def test_register_seller_missing_store_name_fails(api_client):
    """Verifies registering as a SELLER without store_name fails validation."""
    payload = {
        "email": "seller_no_store@example.com",
        "password": "StrongPassword123!",
        "first_name": "Bob",
        "last_name": "Builder",
        "role": User.Role.SELLER
    }
    response = api_client.post("/api/v1/auth/register/", data=payload, format="json")
    
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "store_name" in response.data


@pytest.mark.django_db
def test_register_seller_with_store_name_success(api_client):
    """Verifies registering as a SELLER creates an unverified SellerProfile."""
    payload = {
        "email": "newseller@example.com",
        "password": "StrongPassword123!",
        "first_name": "Charlie",
        "last_name": "Brown",
        "role": User.Role.SELLER,
        "store_name": "Charlie Book Nook"
    }
    response = api_client.post("/api/v1/auth/register/", data=payload, format="json")
    
    assert response.status_code == status.HTTP_201_CREATED
    
    # Verify unverified seller profile was created in DB
    user = User.objects.get(email=payload["email"])
    assert hasattr(user, "seller_profile")
    assert user.seller_profile.store_name == "Charlie Book Nook"
    assert user.seller_profile.verified is False


# 2. Authentication Endpoint Tests (Login, Logout, Token Refresh)

@pytest.mark.django_db
def test_login_success(api_client, customer_user):
    """Tests JWT login returning token pair."""
    payload = {
        "email": customer_user.email,
        "password": "Password123!"
    }
    response = api_client.post("/api/v1/auth/login/", data=payload, format="json")
    
    assert response.status_code == status.HTTP_200_OK
    assert "access" in response.data or "tokens" in response.data or "token" in response.data


@pytest.mark.django_db
def test_login_invalid_credentials(api_client, customer_user):
    """Verifies login failure with incorrect password."""
    payload = {
        "email": customer_user.email,
        "password": "WrongPassword123!"
    }
    response = api_client.post("/api/v1/auth/login/", data=payload, format="json")
    
    assert response.status_code == status.HTTP_401_UNAUTHORIZED


# 3. User Profile Endpoint Tests (/api/v1/auth/me/)

@pytest.mark.django_db
def test_get_me_unauthenticated_fails(api_client):
    """Verifies /api/v1/auth/me/ requires authentication."""
    response = api_client.get("/api/v1/auth/me/")
    assert response.status_code == status.HTTP_401_UNAUTHORIZED


@pytest.mark.django_db
def test_get_me_authenticated_success(customer_client, customer_user):
    """Verifies retrieving current user profile payload matching UserSerializer."""
    response = customer_client.get("/api/v1/auth/me/")
    
    assert response.status_code == status.HTTP_200_OK
    assert response.data["email"] == customer_user.email
    assert response.data["role"] == User.Role.CUSTOMER
    assert "profile" in response.data


@pytest.mark.django_db
def test_update_me_profile_patch(customer_client, customer_user):
    """Verifies updating profile fields via PATCH on /api/v1/auth/me/."""
    payload = {
        "first_name": "JaneUpdated",
        "phone_number": "+9998887776",
        "profile": {
            "city": "New Metropolis",
            "country": "Wonderland"
        }
    }
    response = customer_client.patch("/api/v1/auth/me/", data=payload, format="json")
    
    assert response.status_code == status.HTTP_200_OK
    
    # Reload DB model to assert state changes
    customer_user.refresh_from_db()
    assert customer_user.first_name == "JaneUpdated"
    assert customer_user.phone_number == "+9998887776"


# 4. Apply Seller Endpoint (/api/v1/auth/apply-seller/)

@pytest.mark.django_db
def test_apply_seller_success(customer_client, customer_user):
    """Tests existing customer applying to become a seller using SellerRegistrationSerializer."""
    payload = {
        "store_name": "Jane Rare Books",
        "description": "Specializing in 1st edition classic novels."
    }
    response = customer_client.post("/api/v1/auth/apply-seller/", data=payload, format="json")
    
    assert response.status_code in [status.HTTP_200_OK, status.HTTP_201_CREATED]
    
    # Check SellerProfile creation in DB
    seller_profile = SellerProfile.objects.get(user=customer_user)
    assert seller_profile.store_name == "Jane Rare Books"
    assert seller_profile.verified is False

@pytest.mark.django_db
def test_signed_role_survives_token_refresh(api_client, seller_user):
    from rest_framework_simplejwt.tokens import AccessToken
    seller_user.set_password("test-login-password")
    seller_user.save()
    login = api_client.post("/api/v1/auth/login/", {"email": seller_user.email, "password": "test-login-password"}, format="json")
    assert login.status_code == 200
    assert AccessToken(login.data["access"])["role"] == "SELLER"
    refreshed = api_client.post("/api/v1/auth/refresh/", {"refresh": login.data["refresh"]}, format="json")
    assert refreshed.status_code == 200
    assert AccessToken(refreshed.data["access"])["role"] == "SELLER"
