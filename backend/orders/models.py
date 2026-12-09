from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models

from catalog.models import Product


class CartItem(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='cart_items')
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    size = models.CharField(max_length=10, blank=True)
    quantity = models.PositiveIntegerField(default=1, validators=[MinValueValidator(1)])

    class Meta:
        ordering = ['id']
        constraints = [
            models.UniqueConstraint(fields=['user', 'product', 'size'], name='one_cart_row_per_product_size'),
        ]

    def __str__(self):
        return f'{self.quantity} x {self.product.name}'


class WishlistItem(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='wishlist_items')
    product = models.ForeignKey(Product, on_delete=models.CASCADE)

    class Meta:
        ordering = ['-id']
        constraints = [
            models.UniqueConstraint(fields=['user', 'product'], name='one_wishlist_row_per_product'),
        ]

    def __str__(self):
        return self.product.name


class Order(models.Model):
    class Status(models.TextChoices):
        PENDING = 'Pending'
        PROCESSING = 'Processing'
        COMPLETED = 'Completed'
        CANCELLED = 'Cancelled'
        REFUSED = 'Refused'
        RETURNED = 'Returned'

    # In these three cases the clothes come back to the shop.
    CLOSED = [Status.CANCELLED, Status.REFUSED, Status.RETURNED]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name='orders')
    name = models.CharField(max_length=100)
    phone = models.CharField(max_length=11)
    city = models.CharField(max_length=60)
    address = models.CharField(max_length=300)
    total = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']

    @property
    def number(self):
        """The order number customers see, e.g. AZ-00012."""
        return f'AZ-{self.id:05d}'

    def __str__(self):
        return f'Order {self.number}'


class OrderItem(models.Model):
    """The name and price are copied here, so old orders stay correct if a product changes."""

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    product = models.ForeignKey(Product, on_delete=models.SET_NULL, null=True)
    product_name = models.CharField(max_length=120)
    size = models.CharField(max_length=10, blank=True)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.PositiveIntegerField()

    def __str__(self):
        return f'{self.quantity} x {self.product_name}'
