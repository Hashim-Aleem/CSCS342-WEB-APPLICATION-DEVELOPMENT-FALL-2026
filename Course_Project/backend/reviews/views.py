from django.db.models import Avg
from rest_framework import status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.generics import get_object_or_404
from rest_framework.permissions import IsAuthenticatedOrReadOnly
from rest_framework.response import Response
from rest_framework.views import APIView

from catalog.models import Product
from orders.models import Order, OrderItem

from .models import Review
from .serializers import ReviewSerializer


def has_received(user, product):
    """True if this customer has a completed order with this product."""
    return OrderItem.objects.filter(
        order__user=user, order__status=Order.Status.COMPLETED, product=product,
    ).exists()


class ProductReviewsView(APIView):
    # Everyone can read reviews. You must log in to write one.
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get(self, request, product_id):
        product = get_object_or_404(Product, id=product_id)
        reviews = product.reviews.select_related('user')

        my_review_id = None
        can_review = False
        if request.user.is_authenticated:
            mine = reviews.filter(user=request.user).first()
            if mine is not None:
                my_review_id = mine.id
            else:
                can_review = has_received(request.user, product)

        return Response({
            'average': reviews.aggregate(average=Avg('rating'))['average'] or 0,
            'count': reviews.count(),
            'can_review': can_review,
            'my_review_id': my_review_id,
            'items': ReviewSerializer(reviews, many=True).data,
        })

    def post(self, request, product_id):
        product = get_object_or_404(Product, id=product_id)
        if not has_received(request.user, product):
            raise PermissionDenied('You can review a product after your order is completed.')
        if Review.objects.filter(user=request.user, product=product).exists():
            raise ValidationError({'detail': 'You have already reviewed this product.'})

        serializer = ReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(user=request.user, product=product)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class ReviewView(APIView):
    def patch(self, request, review_id):
        # Only the person who wrote a review can edit it.
        review = get_object_or_404(Review, id=review_id, user=request.user)
        serializer = ReviewSerializer(review, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request, review_id):
        review = get_object_or_404(Review, id=review_id)
        # The writer can delete it, and so can an admin (to remove rude reviews).
        if review.user != request.user and not request.user.is_staff:
            raise PermissionDenied('You can delete only your own review.')
        review.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
