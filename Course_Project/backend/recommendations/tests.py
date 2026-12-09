from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from catalog.models import Category, Product
from orders.models import WishlistItem

from .engine import cosine_similarity


class RecommendationTest(APITestCase):
    def setUp(self):
        tops = Category.objects.create(name='Tops')
        shoes = Category.objects.create(name='Shoes')
        self.blue = self.make(tops, 'Blue Formal Shirt', 'men')
        self.navy = self.make(tops, 'Navy Formal Shirt', 'men')
        self.sold_out = self.make(tops, 'Black Formal Shirt', 'men', stock=0)
        self.sandals = self.make(shoes, 'Leather Sandals', 'women', is_featured=True)
        self.user = User.objects.create_user('ali@example.com', 'ali@example.com', 'Strong-Pass-482')

    def make(self, category, name, gender, stock=5, **extra):
        return Product.objects.create(
            category=category, name=name, gender=gender, description=name, price=1000, stock=stock, **extra,
        )

    def test_cosine_similarity(self):
        self.assertAlmostEqual(cosine_similarity({'a': 1}, {'a': 5}), 1)
        self.assertEqual(cosine_similarity({'a': 1}, {'b': 1}), 0)
        self.assertEqual(cosine_similarity({}, {'b': 1}), 0)

    def test_similar_products(self):
        names = [p['name'] for p in self.client.get(f'/api/products/{self.blue.id}/similar/').data]
        self.assertEqual(names, ['Navy Formal Shirt', 'Leather Sandals'])  # no sold-out shirt
        self.assertEqual(self.client.get('/api/products/999/similar/').status_code, 404)

    def test_visitor_gets_featured_products(self):
        data = self.client.get('/api/recommendations/').data
        self.assertFalse(data['personal'])
        self.assertEqual(data['products'][0]['name'], 'Leather Sandals')

    def test_customer_gets_personal_products(self):
        self.client.force_authenticate(self.user)
        for visit in range(2):
            self.assertEqual(self.client.post(f'/api/products/{self.blue.id}/view/').status_code, 204)
        data = self.client.get('/api/recommendations/').data
        self.assertTrue(data['personal'])
        self.assertEqual(data['products'][0]['name'], 'Navy Formal Shirt')
        self.assertNotIn('Blue Formal Shirt', [p['name'] for p in data['products']])

    def test_wishlist_counts_more_than_a_view(self):
        self.client.force_authenticate(self.user)
        heels = self.make(self.sandals.category, 'Leather Heels', 'women')
        self.client.post(f'/api/products/{self.blue.id}/view/')
        WishlistItem.objects.create(user=self.user, product=self.sandals)
        products = self.client.get('/api/recommendations/').data['products']
        self.assertEqual(products[0]['id'], heels.id)

    def test_view_needs_login(self):
        self.assertEqual(self.client.post(f'/api/products/{self.blue.id}/view/').status_code, 401)
