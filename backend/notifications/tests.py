from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from catalog.models import Category, Product

DELIVERY = {'name': 'Ali Khan', 'phone': '03001234567', 'city': 'Lahore', 'address': 'House 1, Street 2, Gulberg'}


class NotificationTest(APITestCase):
    def setUp(self):
        category = Category.objects.create(name='Tops')
        self.product = Product.objects.create(category=category, name='Shirt', description='d', price=1000, stock=5)
        self.customer = User.objects.create_user('ali@example.com', 'ali@example.com', 'Strong-Pass-482')
        self.admin = User.objects.create_superuser('admin', 'admin@example.com', 'Strong-Pass-482')

    def test_order_notifications(self):
        # The customer orders, so the admin is told.
        self.client.force_authenticate(self.customer)
        self.client.post('/api/cart/', {'product': self.product.id, 'quantity': 1})
        order_id = self.client.post('/api/orders/', DELIVERY).data['id']
        self.assertEqual(self.client.get('/api/notifications/').data['unread'], 0)

        self.client.force_authenticate(self.admin)
        data = self.client.get('/api/notifications/').data
        self.assertEqual(data['unread'], 1)
        self.assertIn('New order', data['items'][0]['message'])

        # The admin changes the status, so the customer is told. Saving the same status again does nothing.
        for attempt in range(2):
            self.client.patch(f'/api/admin/orders/{order_id}/', {'status': 'Processing'})
        self.client.force_authenticate(self.customer)
        data = self.client.get('/api/notifications/').data
        self.assertEqual(data['unread'], 1)
        self.assertIn('is now Processing', data['items'][0]['message'])

        # Reading them clears the number, but only for this user.
        self.assertEqual(self.client.post('/api/notifications/read/').status_code, 204)
        self.assertEqual(self.client.get('/api/notifications/').data['unread'], 0)
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.get('/api/notifications/').data['unread'], 1)

    def test_needs_login(self):
        self.assertEqual(self.client.get('/api/notifications/').status_code, 401)
