from rest_framework import viewsets, status, permissions
from rest_framework.response import Response
from rest_framework.decorators import action

from .models import Cart, CartItem
from .serializers import CartSerializer, CartItemSerializer
from .services import CartService

class CartViewSet(viewsets.ViewSet):
    serializer_class = CartSerializer
    permission_classes = [permissions.IsAuthenticated]

    def list(self, request):
        cart = CartService.get_or_create_cart(request.user)
        serializer = CartSerializer(cart)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @action(detail=False, methods=['post'], url_path='items')
    def add_item(self, request):
        serializer = CartItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        book_id = serializer.validated_data['book_id']
        quantity = serializer.validated_data.get('quantity', 1)

        cart_item = CartService.add_item_to_cart(
            user=request.user,
            book_id=str(book_id),
            quantity=quantity
        )
        return Response(CartItemSerializer(cart_item).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['patch'], url_path=r'items/(?P<item_id>[^/.]+)')
    def update_item(self, request, item_id=None):
        quantity = request.data.get('quantity')
        if quantity is None:
            return Response({'quantity': 'This field is required.'}, status=status.HTTP_400_BAD_REQUEST)

        cart_item = CartService.update_item_quantity(
            user=request.user,
            item_id=item_id,
            quantity=int(quantity)
        )
        return Response(CartItemSerializer(cart_item).data, status=status.HTTP_200_OK)

    @action(detail=False, methods=['delete'], url_path=r'items/(?P<item_id>[^/.]+)')
    def remove_item(self, request, item_id=None):
        CartService.remove_item_from_cart(user=request.user, item_id=item_id)
        return Response(status=status.HTTP_204_NO_CONTENT)