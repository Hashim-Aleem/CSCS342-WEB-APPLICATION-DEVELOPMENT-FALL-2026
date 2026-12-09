from django.core.validators import MinValueValidator
from django.db import models


class Category(models.Model):
    name = models.CharField(max_length=60, unique=True)

    class Meta:
        ordering = ['name']
        verbose_name_plural = 'categories'

    def __str__(self):
        return self.name


class Product(models.Model):
    class Gender(models.TextChoices):
        MEN = 'men'
        WOMEN = 'women'
        UNISEX = 'unisex'

    # PROTECT: a category cannot be deleted while it still has products.
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name='products')
    name = models.CharField(max_length=120)
    description = models.TextField()
    price = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(1)])
    stock = models.PositiveIntegerField(default=0)
    sizes = models.CharField(max_length=100, blank=True, help_text='Separate with commas, e.g. S,M,L,XL')
    gender = models.CharField(max_length=10, choices=Gender.choices, default=Gender.UNISEX)
    color = models.CharField(max_length=60, blank=True)
    brand = models.CharField(max_length=60, blank=True)
    image = models.ImageField(upload_to='products/', blank=True)
    # The picture's original web address, used only if there is no saved picture.
    image_source = models.URLField(max_length=500, blank=True)
    is_featured = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']

    def __str__(self):
        return self.name

    def size_list(self):
        """Turn the text 'S,M,L' into the list ['S', 'M', 'L']."""
        sizes = []
        for size in self.sizes.split(','):
            size = size.strip()
            if size and size not in sizes:
                sizes.append(size)
        return sizes
