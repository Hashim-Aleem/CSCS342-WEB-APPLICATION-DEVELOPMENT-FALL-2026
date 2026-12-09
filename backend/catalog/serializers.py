from rest_framework import serializers
from rest_framework.validators import UniqueValidator

from .models import Category, Product


class CategorySerializer(serializers.ModelSerializer):
    name = serializers.CharField(
        max_length=60,
        validators=[UniqueValidator(Category.objects.all(), message='This category already exists.', lookup='iexact')],
    )
    product_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Category
        fields = ['id', 'name', 'product_count']


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    size_list = serializers.ListField(read_only=True)
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'description', 'price', 'stock', 'sizes', 'size_list', 'gender', 'color', 'brand',
            'category', 'category_name', 'image', 'image_url', 'is_featured', 'created_at',
        ]
        extra_kwargs = {'image': {'write_only': True, 'required': False}}

    def get_image_url(self, product):
        if product.image:
            return product.image.url
        return product.image_source

    def validate_sizes(self, value):
        for size in value.split(','):
            if len(size.strip()) > 10:
                raise serializers.ValidationError('Each size can have at most 10 characters.')
        return value

    def validate_image(self, image):
        if image and image.size > 5 * 1024 * 1024:
            raise serializers.ValidationError('The image must be smaller than 5 MB.')
        return image
