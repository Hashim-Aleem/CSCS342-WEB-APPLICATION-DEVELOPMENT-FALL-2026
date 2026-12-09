from datetime import timedelta

from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import Count, F, Sum
from django.db.models.functions import TruncDate
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from catalog.models import Product
from catalog.serializers import ProductSerializer
from notifications.services import (
    notify_admins_of_cancelled_order, notify_admins_of_new_order, notify_customer_of_status,
)

from .models import CartItem, Order, OrderItem, WishlistItem
from .serializers import (
    AddToCartSerializer, CartItemSerializer, CheckoutSerializer,
    OrderSerializer, OrderStatusSerializer, QuantitySerializer, WishlistItemSerializer,
)


def check_stock(product, user, quantity, skip_item_id=None):
    """Stop if the user's cart would hold more than we have (all sizes share one stock number)."""
    other_rows = CartItem.objects.filter(user=user, product=product).exclude(id=skip_item_id)
    already_in_cart = other_rows.aggregate(total=Sum('quantity'))['total'] or 0
    if already_in_cart + quantity > product.stock:
        raise ValidationError({'detail': f'Only {product.stock} of "{product.name}" in stock.'})


def return_stock(order):
    """Put an order's items back in stock."""
    for item in order.items.all():
        Product.objects.filter(id=item.product_id).update(stock=F('stock') + item.quantity)


class CartView(APIView):
    def get(self, request):
        items = CartItem.objects.filter(user=request.user).select_related('product__category')
        return Response(CartItemSerializer(items, many=True).data)

    @transaction.atomic
    def post(self, request):
        serializer = AddToCartSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        # If the same product and size is already in the cart, increase its quantity.
        item = CartItem.objects.filter(user=request.user, product=data['product'], size=data['size']).first()
        check_stock(data['product'], request.user, data['quantity'])
        if item is None:
            item = CartItem(user=request.user, product=data['product'], size=data['size'], quantity=0)
        item.quantity += data['quantity']
        item.save()
        return Response(CartItemSerializer(item).data, status=status.HTTP_201_CREATED)


class CartItemView(APIView):
    def get_item(self, request, item_id):
        # Searching only this user's rows stops people changing someone else's cart.
        return generics.get_object_or_404(CartItem, id=item_id, user=request.user)

    def patch(self, request, item_id):
        item = self.get_item(request, item_id)
        serializer = QuantitySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        quantity = serializer.validated_data['quantity']

        # Making the quantity smaller is always allowed.
        if quantity > item.quantity:
            check_stock(item.product, request.user, quantity, skip_item_id=item.id)
        item.quantity = quantity
        item.save()
        return Response(CartItemSerializer(item).data)

    def delete(self, request, item_id):
        self.get_item(request, item_id).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class WishlistView(APIView):
    def get(self, request):
        items = WishlistItem.objects.filter(user=request.user).select_related('product__category')
        return Response(WishlistItemSerializer(items, many=True).data)

    def post(self, request):
        serializer = WishlistItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        # get_or_create: saving the same product twice does nothing.
        item, created = WishlistItem.objects.get_or_create(
            user=request.user, product=serializer.validated_data['product'],
        )
        return Response(WishlistItemSerializer(item).data, status=status.HTTP_201_CREATED)


class WishlistItemView(APIView):
    def delete(self, request, item_id):
        generics.get_object_or_404(WishlistItem, id=item_id, user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class OrderListView(APIView):
    def get(self, request):
        """A customer's own order history."""
        orders = Order.objects.filter(user=request.user).select_related('user').prefetch_related('items__product')
        return Response(OrderSerializer(orders, many=True).data)

    # atomic: if anything fails, every change is undone.
    @transaction.atomic
    def post(self, request):
        """Place an order from everything in the cart."""
        serializer = CheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        cart_items = list(CartItem.objects.filter(user=request.user).select_related('product'))
        if not cart_items:
            raise ValidationError({'detail': 'Your cart is empty.'})

        order = Order.objects.create(user=request.user, **serializer.validated_data)
        total = 0
        for item in cart_items:
            product = item.product
            # Reduce the stock only if there is enough left.
            updated = Product.objects.filter(id=product.id, stock__gte=item.quantity).update(
                stock=F('stock') - item.quantity
            )
            if updated == 0:
                raise ValidationError({'detail': f'Sorry, "{product.name}" does not have enough stock.'})

            OrderItem.objects.create(
                order=order, product=product, product_name=product.name,
                size=item.size, price=product.price, quantity=item.quantity,
            )
            # The price comes from our database, never from the browser.
            total += product.price * item.quantity

        order.total = total
        order.save()
        CartItem.objects.filter(user=request.user).delete()
        notify_admins_of_new_order(order)
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class CancelOrderView(APIView):
    @transaction.atomic
    def post(self, request, order_id):
        order = generics.get_object_or_404(Order, id=order_id, user=request.user)

        # Cancel only if it is still pending. update() returns how many rows changed.
        updated = Order.objects.filter(id=order.id, status=Order.Status.PENDING).update(status=Order.Status.CANCELLED)
        if updated == 0:
            raise ValidationError({'detail': 'Only a pending order can be cancelled.'})

        order.refresh_from_db()
        return_stock(order)
        notify_admins_of_cancelled_order(order)
        return Response(OrderSerializer(order).data)


class AdminOrderListView(generics.ListAPIView):
    permission_classes = [IsAdminUser]
    serializer_class = OrderSerializer

    def get_queryset(self):
        orders = Order.objects.select_related('user').prefetch_related('items__product')
        status_filter = self.request.query_params.get('status', '')
        if status_filter:
            orders = orders.filter(status=status_filter)
        return orders


class AdminOrderView(APIView):
    permission_classes = [IsAdminUser]

    @transaction.atomic
    def patch(self, request, order_id):
        order = generics.get_object_or_404(Order, id=order_id)
        serializer = OrderStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        new_status = serializer.validated_data['status']

        was_closed = order.status in Order.CLOSED
        will_be_closed = new_status in Order.CLOSED
        if was_closed and not will_be_closed:
            raise ValidationError({'detail': f'A {order.status.lower()} order cannot be reopened.'})

        # When an order is cancelled, refused or returned, put its items back in stock once.
        if will_be_closed and not was_closed:
            return_stock(order)

        status_changed = order.status != new_status
        order.status = new_status
        order.save()
        if status_changed:
            notify_customer_of_status(order)
        return Response(OrderSerializer(order).data)


def get_daily_sales(days=15):
    """Sales for each of the last 15 days. Days without any orders are 0."""
    today = timezone.localdate()
    first_day = today - timedelta(days=days - 1)

    orders = Order.objects.exclude(status__in=Order.CLOSED).annotate(day=TruncDate('created_at'))
    orders = orders.filter(day__gte=first_day).order_by()
    sales = {}
    for row in orders.values('day').annotate(total=Sum('total'), count=Count('id')):
        sales[row['day']] = row

    result = []
    for number in range(days):
        day = first_day + timedelta(days=number)
        row = sales.get(day, {'total': 0, 'count': 0})
        result.append({
            'date': day.isoformat(),
            'label': f'{day.day} {day:%b}',
            'net_sales': row['total'],
            'orders': row['count'],
        })
    return result


class DashboardView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        orders = Order.objects.all()
        sales = orders.exclude(status__in=Order.CLOSED).aggregate(total=Sum('total'))['total'] or 0
        counts = dict(orders.order_by().values_list('status').annotate(Count('id')))
        low_stock = Product.objects.select_related('category').filter(stock__lte=5).order_by('stock')[:5]
        recent = orders.select_related('user').prefetch_related('items__product')[:5]

        status_counts = []
        for name in Order.Status.values:
            status_counts.append({'label': name, 'count': counts.get(name, 0)})

        # Total money earned from each category.
        sold_items = OrderItem.objects.exclude(order__status__in=Order.CLOSED).filter(product__isnull=False)
        category_sales = sold_items.values(label=F('product__category__name')).annotate(
            net_sales=Sum(F('price') * F('quantity'))
        ).order_by('-net_sales')

        return Response({
            'products': Product.objects.count(),
            'customers': User.objects.filter(is_staff=False).count(),
            'orders': orders.count(),
            'sales': sales,
            'status_counts': status_counts,
            'daily_sales': get_daily_sales(),
            'category_sales': list(category_sales),
            'low_stock': ProductSerializer(low_stock, many=True).data,
            'recent_orders': OrderSerializer(recent, many=True).data,
        })
