from rest_framework import serializers

from accounts.validators import phone_validator
from catalog.models import Product
from catalog.serializers import ProductSerializer

from .models import CartItem, Order, OrderItem, WishlistItem


class CartItemSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)
    subtotal = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = ['id', 'product', 'size', 'quantity', 'subtotal']

    def get_subtotal(self, item):
        return item.product.price * item.quantity


class AddToCartSerializer(serializers.Serializer):
    product = serializers.PrimaryKeyRelatedField(queryset=Product.objects.all())
    size = serializers.CharField(max_length=10, allow_blank=True, default='')
    quantity = serializers.IntegerField(min_value=1, max_value=1000, default=1)

    def validate(self, data):
        sizes = data['product'].size_list()
        if sizes and data['size'] not in sizes:
            raise serializers.ValidationError({'size': 'Please choose a size.'})
        if not sizes:
            data['size'] = ''
        return data


class WishlistItemSerializer(serializers.ModelSerializer):
    product_details = ProductSerializer(source='product', read_only=True)

    class Meta:
        model = WishlistItem
        fields = ['id', 'product', 'product_details']
        extra_kwargs = {'product': {'write_only': True}}


class QuantitySerializer(serializers.Serializer):
    quantity = serializers.IntegerField(min_value=1, max_value=1000)


class CheckoutSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=100)
    phone = serializers.CharField(validators=[phone_validator])
    city = serializers.CharField(max_length=60)
    address = serializers.CharField(min_length=10, max_length=300)


class OrderItemSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = ['id', 'product', 'product_name', 'image_url', 'size', 'price', 'quantity']

    def get_image_url(self, item):
        # The product may have been deleted since the order was placed.
        if item.product is None:
            return ''
        return ProductSerializer().get_image_url(item.product)


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    email = serializers.CharField(source='user.email', read_only=True)

    class Meta:
        model = Order
        fields = ['id', 'name', 'email', 'phone', 'city', 'address', 'total', 'status', 'created_at', 'items']


class OrderStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Order.Status.choices)
