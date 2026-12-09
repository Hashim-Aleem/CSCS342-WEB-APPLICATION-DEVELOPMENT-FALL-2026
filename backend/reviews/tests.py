from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from catalog.models import Category, Product
from orders.models import Order, OrderItem


class ReviewTest(APITestCase):
    def setUp(self):
        category = Category.objects.create(name='Tops')
        self.product = Product.objects.create(category=category, name='Shirt', description='d', price=1000, stock=5)
        self.buyer = User.objects.create_user('ali@example.com', 'ali@example.com', 'Strong-Pass-482', first_name='Ali Khan')
        self.other = User.objects.create_user('sara@example.com', 'sara@example.com', 'Strong-Pass-482')
        self.admin = User.objects.create_superuser('admin', 'admin@example.com', 'Strong-Pass-482')
        self.order = Order.objects.create(user=self.buyer, name='Ali', phone='03001234567', city='Lahore', address='Gulberg')
        OrderItem.objects.create(order=self.order, product=self.product, product_name='Shirt', price=1000, quantity=1)
        self.address = f'/api/products/{self.product.id}/reviews/'
        self.review = {'rating': 4, 'comment': 'Good quality'}

    def complete_order(self):
        self.order.status = Order.Status.COMPLETED
        self.order.save()

    def test_who_can_review(self):
        self.assertEqual(self.client.post(self.address, self.review).status_code, 401)
        self.client.force_authenticate(self.buyer)
        self.assertEqual(self.client.post(self.address, self.review).status_code, 403)  # order still pending
        self.complete_order()
        self.assertTrue(self.client.get(self.address).data['can_review'])
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.post(self.address, self.review).status_code, 403)  # never bought it

    def test_add_edit_delete(self):
        self.complete_order()
        self.client.force_authenticate(self.buyer)
        self.assertEqual(self.client.post(self.address, {'rating': 6, 'comment': 'x'}).status_code, 400)
        self.assertEqual(self.client.post(self.address, {'rating': 5, 'comment': ''}).status_code, 400)
        review_id = self.client.post(self.address, self.review).data['id']
        self.assertEqual(self.client.post(self.address, self.review).status_code, 400)  # only one each

        one = f'/api/reviews/{review_id}/'
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.patch(one, {'rating': 1}).status_code, 404)
        self.assertEqual(self.client.delete(one).status_code, 403)

        self.client.force_authenticate(self.buyer)
        self.assertEqual(self.client.patch(one, {'rating': 5}).status_code, 200)
        data = self.client.get(self.address).data
        self.assertEqual((data['average'], data['count'], data['my_review_id']), (5, 1, review_id))
        self.assertEqual(data['items'][0]['customer'], 'Ali')
        self.assertEqual(self.client.delete(one).status_code, 204)

    def test_visitor_reads_and_admin_deletes(self):
        self.complete_order()
        self.client.force_authenticate(self.buyer)
        review_id = self.client.post(self.address, self.review).data['id']
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(self.address).data['count'], 1)
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.delete(f'/api/reviews/{review_id}/').status_code, 204)
