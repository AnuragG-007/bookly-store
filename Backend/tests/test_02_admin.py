import pytest
from rest_framework import status
from apps.users.models import User, SellerProfile

# 1. Permission Tests (IsAdminUserPermission)

@pytest.mark.django_db
def test_admin_panel_unauthenticated_fails(api_client):
    """Verifies unauthenticated users get 401 Unauthorized."""
    response = api_client.get("/api/v1/admin-panel/sellers/")
    assert response.status_code == status.HTTP_401_UNAUTHORIZED


@pytest.mark.django_db
def test_admin_panel_customer_forbidden(customer_client):
    """Verifies standard customer user receives 403 Forbidden."""
    response = customer_client.get("/api/v1/admin-panel/sellers/")
    assert response.status_code == status.HTTP_403_FORBIDDEN


@pytest.mark.django_db
def test_admin_panel_seller_forbidden(seller_client):
    """Verifies standard seller user receives 403 Forbidden."""
    response = seller_client.get("/api/v1/admin-panel/sellers/")
    assert response.status_code == status.HTTP_403_FORBIDDEN


# 2. Admin Seller Management CRUD Tests

@pytest.mark.django_db
def test_list_sellers_as_admin(admin_client, seller_user, unverified_seller_user):
    """Tests GET /api/v1/admin-panel/sellers/ as admin user."""
    response = admin_client.get("/api/v1/admin-panel/sellers/")
    
    assert response.status_code == status.HTTP_200_OK
    # Handles both paginated and plain list responses
    if isinstance(response.data, list):
        results = response.data
    else:
        results = response.data.get("results", [])
    assert len(results) >= 2


@pytest.mark.django_db
def test_get_seller_detail_as_admin(admin_client, unverified_seller_user):
    """Tests GET /api/v1/admin-panel/sellers/{id}/ detail endpoint."""
    seller_id = unverified_seller_user.seller_profile.id
    response = admin_client.get(f"/api/v1/admin-panel/sellers/{seller_id}/")
    
    assert response.status_code == status.HTTP_200_OK
    assert response.data["id"] == str(seller_id)
    assert response.data["store_name"] == unverified_seller_user.seller_profile.store_name


@pytest.mark.django_db
def test_patch_seller_profile_as_admin(admin_client, unverified_seller_user):
    """Tests PATCH /api/v1/admin-panel/sellers/{id}/ to update description/store name."""
    seller = unverified_seller_user.seller_profile
    payload = {
        "store_name": "Updated Store Name",
        "description": "Updated by admin"
    }
    response = admin_client.patch(f"/api/v1/admin-panel/sellers/{seller.id}/", data=payload, format="json")
    
    assert response.status_code == status.HTTP_200_OK
    
    seller.refresh_from_db()
    assert seller.store_name == "Updated Store Name"
    assert seller.description == "Updated by admin"


@pytest.mark.django_db
def test_delete_seller_profile_as_admin(admin_client, unverified_seller_user):
    """Tests DELETE /api/v1/admin-panel/sellers/{id}/."""
    seller_id = unverified_seller_user.seller_profile.id
    response = admin_client.delete(f"/api/v1/admin-panel/sellers/{seller_id}/")
    
    assert response.status_code == status.HTTP_204_NO_CONTENT
    assert not SellerProfile.objects.filter(id=seller_id).exists()


# 3. Custom Actions: approve_seller and reject_seller

@pytest.mark.django_db
def test_approve_seller_action(admin_client, unverified_seller_user):
    """Tests POST /api/v1/admin-panel/sellers/{id}/approve/ atomic workflow."""
    seller = unverified_seller_user.seller_profile
    user = unverified_seller_user
    
    # Pre-check initial unverified state
    assert seller.verified is False
    assert user.role == User.Role.CUSTOMER

    response = admin_client.post(f"/api/v1/admin-panel/sellers/{seller.id}/approve/")
    
    assert response.status_code == status.HTTP_200_OK
    assert f"approved successfully" in response.data["detail"]

    # Verify DB state updates across seller profile and user role
    seller.refresh_from_db()
    user.refresh_from_db()
    assert seller.verified is True
    assert user.role == User.Role.SELLER


@pytest.mark.django_db
def test_reject_seller_action(admin_client, seller_user):
    """Tests POST /api/v1/admin-panel/sellers/{id}/reject/ action."""
    seller = seller_user.seller_profile
    assert seller.verified is True

    response = admin_client.post(f"/api/v1/admin-panel/sellers/{seller.id}/reject/")
    
    assert response.status_code == status.HTTP_200_OK
    assert "marked as unverified/rejected" in response.data["detail"]

    seller.refresh_from_db()
    assert seller.verified is False