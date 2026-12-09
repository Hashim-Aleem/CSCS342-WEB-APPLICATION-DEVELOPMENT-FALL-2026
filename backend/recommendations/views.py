from rest_framework import status
from rest_framework.generics import get_object_or_404
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from catalog.models import Product
from catalog.serializers import ProductSerializer

from .engine import recommend_for, similar_products
from .models import ProductView


class RecommendationsView(APIView):
    """Products chosen for this customer. Visitors get featured products."""

    permission_classes = [AllowAny]

    def get(self, request):
        products, is_personal = recommend_for(request.user)
        return Response({'personal': is_personal, 'products': ProductSerializer(products, many=True).data})


class SimilarProductsView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, product_id):
        product = get_object_or_404(Product, id=product_id)
        return Response(ProductSerializer(similar_products(product), many=True).data)


class RecordView(APIView):
    """React calls this when a logged-in customer opens a product page."""

    def post(self, request, product_id):
        product = get_object_or_404(Product, id=product_id)
        ProductView.objects.update_or_create(user=request.user, product=product)
        return Response(status=status.HTTP_204_NO_CONTENT)
