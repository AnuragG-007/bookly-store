from django.urls import path
from .views import CartViewSet

urlpatterns = [
    path('', CartViewSet.as_view({'get': 'list'}), name='cart_detail'),
    path('items/', CartViewSet.as_view({'post': 'add_item'}), name='cart_add_item'),
    path('items/<uuid:item_id>/', CartViewSet.as_view({'patch': 'update_item', 'delete': 'remove_item'}), name='cart_item_detail'),
]