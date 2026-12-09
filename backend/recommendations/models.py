from django.conf import settings
from django.db import models

from catalog.models import Product


class ProductView(models.Model):
    """Remembers which products a customer has looked at."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    viewed_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-viewed_at']
        constraints = [
            models.UniqueConstraint(fields=['user', 'product'], name='one_view_row_per_product'),
        ]

    def __str__(self):
        return self.product.name
