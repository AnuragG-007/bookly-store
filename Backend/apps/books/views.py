from rest_framework import viewsets, status, permissions, filters
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.response import Response

from .models import Book, Category, Author, Publisher
from .serializers import (
    BookDetailSerializer,
    BookCreateUpdateSerializer,
    CategorySerializer,
    AuthorSerializer,
    PublisherSerializer
)
from .permissions import IsBookOwnerOrReadOnly, IsAdminOrSellerOrReadOnly, IsSellerUser
from .services import BookService, MasterDataService
from .filters import BookFilter


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrSellerOrReadOnly]


class AuthorViewSet(viewsets.ModelViewSet):
    queryset = Author.objects.all()
    serializer_class = AuthorSerializer
    permission_classes = [IsAdminOrSellerOrReadOnly]


class PublisherViewSet(viewsets.ModelViewSet):
    queryset = Publisher.objects.all()
    serializer_class = PublisherSerializer
    permission_classes = [IsAdminOrSellerOrReadOnly]


class BookViewSet(viewsets.ModelViewSet):
    queryset = Book.objects.select_related('category', 'author', 'publisher', 'seller').all()
    permission_classes = [IsBookOwnerOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_class = BookFilter
    search_fields = ['title', 'isbn', 'description', 'author__name']
    ordering_fields = ['price', 'created_at', 'title', 'stock_quantity']
    ordering = ['-created_at']

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return BookCreateUpdateSerializer
        return BookDetailSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        book = BookService.create_book(
            user=request.user,
            validated_data=serializer.validated_data
        )
        
        output_serializer = BookDetailSerializer(book)
        return Response(output_serializer.data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)

        updated_book = BookService.update_book(
            user=request.user,
            book_id=str(instance.id),
            validated_data=serializer.validated_data
        )

        output_serializer = BookDetailSerializer(updated_book)
        return Response(output_serializer.data, status=status.HTTP_200_OK)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        BookService.delete_book(user=request.user, book_id=str(instance.id))
        return Response(status=status.HTTP_204_NO_CONTENT)