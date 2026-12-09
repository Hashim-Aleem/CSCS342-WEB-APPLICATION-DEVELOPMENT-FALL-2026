from django.db.models import Count, ProtectedError, Q, Sum
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.pagination import LimitOffsetPagination
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response

from .models import Category, Product
from .permissions import IsAdminOrReadOnly
from .serializers import CategorySerializer, ProductSerializer


class ProductPagination(LimitOffsetPagination):
    # e.g. ?limit=48&offset=96 skips the first 96 products and sends the next 48.
    default_limit = 48
    max_limit = 100


class CategoryViewSet(viewsets.ModelViewSet):
    """List, add, edit and delete categories."""

    queryset = Category.objects.annotate(product_count=Count('products')).order_by('name')
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]

    def destroy(self, request, *args, **kwargs):
        category = self.get_object()
        try:
            category.delete()
        except ProtectedError:
            return Response(
                {'detail': 'This category still has products. Move or delete them first.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)


class ProductViewSet(viewsets.ModelViewSet):
    """List, view, add, edit and delete products."""

    serializer_class = ProductSerializer
    permission_classes = [IsAdminOrReadOnly]
    pagination_class = ProductPagination

    def get_queryset(self):
        products = Product.objects.select_related('category')
        # Filters come from the address, e.g. /api/products/?search=kurta&category=2
        params = self.request.query_params

        # Every word must match. "shirts" also finds "shirt".
        for word in params.get('search', '').split():
            if len(word) > 3 and word.lower().endswith('s'):
                word = word[:-1]
            products = products.filter(
                Q(name__icontains=word)
                | Q(description__icontains=word)
                | Q(category__name__icontains=word)
                | Q(color__icontains=word)
                | Q(brand__icontains=word)
            )

        category = params.get('category', '')
        if category:
            products = products.filter(category__name=category)

        # Unisex products appear under both men and women.
        gender = params.get('gender', '')
        if gender:
            products = products.filter(gender__in=[gender, Product.Gender.UNISEX])

        stock = params.get('stock', '')
        if stock == 'in':
            products = products.filter(stock__gt=0)
        elif stock == 'low':
            products = products.filter(stock__lte=5)
        elif stock == 'out':
            products = products.filter(stock=0)

        sort = params.get('sort', '')
        if sort == 'price-low':
            products = products.order_by('price', 'id')
        elif sort == 'price-high':
            products = products.order_by('-price', 'id')
        elif sort == 'name':
            products = products.order_by('name', 'id')
        elif sort == 'stock-low':
            products = products.order_by('stock', 'id')
        elif sort == 'stock-high':
            products = products.order_by('-stock', 'id')
        return products

    @action(detail=False, permission_classes=[IsAdminUser])
    def stats(self, request):
        """Numbers for the top of the admin products page."""
        return Response({
            'total': Product.objects.count(),
            'stock': Product.objects.aggregate(total=Sum('stock'))['total'] or 0,
            'low_stock': Product.objects.filter(stock__lte=5).count(),
            'categories': Category.objects.count(),
        })
