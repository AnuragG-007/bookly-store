import django_filters
from .models import Book

class BookFilter(django_filters.FilterSet):
    min_price = django_filters.NumberFilter(field_name="price", lookup_expr='gte')
    max_price = django_filters.NumberFilter(field_name="price", lookup_expr='lte')
    category = django_filters.UUIDFilter(field_name="category__id")
    seller = django_filters.UUIDFilter(field_name="seller__id")
    author = django_filters.UUIDFilter(field_name="author__id")
    condition = django_filters.CharFilter(field_name="condition")
    sale_available = django_filters.BooleanFilter(field_name="sale_available")
    rent_available = django_filters.BooleanFilter(field_name="rent_available")

    class Meta:
        model = Book
        fields = ['category', 'seller', 'author', 'condition', 'sale_available', 'rent_available']