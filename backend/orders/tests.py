from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from catalog.models import Category, Product

from .models import CartItem, Order

PASSWORD = 'Strong-Pass-482'
DELIVERY = {'name': 'Ali Khan', 'phone': '03001234567', 'city': 'Lahore', 'address': 'House 1, Street 2, Gulberg'}


class StoreTest(APITestCase):
    def setUp(self):
        self.category = Category.objects.create(name='Shirts')
        self.product = Product.objects.create(
            category=self.category, name='Blue Shirt', description='A shirt', price=1000, stock=5, sizes='S,M',
        )
        self.customer = User.objects.create_user('ali@example.com', 'ali@example.com', PASSWORD, first_name='Ali')
        self.other = User.objects.create_user('sara@example.com', 'sara@example.com', PASSWORD, first_name='Sara')
        self.admin = User.objects.create_superuser('admin', 'admin@example.com', PASSWORD)

    def add_to_cart(self, quantity=1, size='M'):
        data = {'product': self.product.id, 'size': size, 'quantity': quantity}
        return self.client.post('/api/cart/', data, format='json')

    # ---- Accounts ----

    def test_register_login_logout(self):
        data = {'name': 'New', 'email': 'New@Example.com', 'password': PASSWORD, 'confirm_password': PASSWORD}
        response = self.client.post('/api/auth/register/', data)
        self.assertEqual(response.status_code, 201)
        self.assertFalse(response.data['user']['is_admin'])
        self.assertNotEqual(User.objects.get(email='new@example.com').password, PASSWORD)

        # The same email cannot register twice.
        self.assertEqual(self.client.post('/api/auth/register/', data).status_code, 400)

        login = self.client.post('/api/auth/login/', {'email': 'new@example.com', 'password': PASSWORD})
        self.assertEqual(login.status_code, 200)
        self.client.credentials(HTTP_AUTHORIZATION='Token ' + login.data['token'])
        self.assertEqual(self.client.get('/api/auth/profile/').status_code, 200)
        self.assertEqual(self.client.post('/api/auth/logout/').status_code, 204)
        self.assertEqual(self.client.get('/api/auth/profile/').status_code, 401)

    def test_bad_registration_and_login(self):
        data = {'name': 'X', 'email': 'x@example.com', 'password': '123', 'confirm_password': '123'}
        self.assertIn('password', self.client.post('/api/auth/register/', data).data)
        data = {'name': 'X', 'email': 'x@example.com', 'password': PASSWORD, 'confirm_password': 'different'}
        self.assertIn('confirm_password', self.client.post('/api/auth/register/', data).data)
        response = self.client.post('/api/auth/login/', {'email': 'ali@example.com', 'password': 'wrong'})
        self.assertEqual(response.status_code, 400)

    def test_profile_update_cannot_make_admin(self):
        self.client.force_authenticate(self.customer)
        data = {'name': 'Ali K', 'phone': '03001234567', 'is_admin': True, 'is_staff': True}
        response = self.client.patch('/api/auth/profile/', data, format='json')
        self.assertEqual(response.status_code, 200)
        self.customer.refresh_from_db()
        self.assertEqual(self.customer.first_name, 'Ali K')
        self.assertFalse(self.customer.is_staff)
        self.assertEqual(self.client.patch('/api/auth/profile/', {'phone': '12'}).status_code, 400)

    # ---- Products and categories ----

    def test_search_and_filter(self):
        self.assertEqual(self.client.get('/api/products/?search=blue shirts').data['count'], 1)
        self.assertEqual(self.client.get('/api/products/?search=zzz').data['count'], 0)
        self.assertEqual(self.client.get('/api/products/?category=Shirts').data['count'], 1)
        self.assertEqual(self.client.get('/api/products/999/').status_code, 404)

    def test_only_admin_can_change_products(self):
        data = {'category': self.category.id, 'name': 'New', 'description': 'd', 'price': '500', 'stock': 1}
        self.assertEqual(self.client.post('/api/products/', data).status_code, 401)
        self.client.force_authenticate(self.customer)
        self.assertEqual(self.client.post('/api/products/', data).status_code, 403)
        self.assertEqual(self.client.delete(f'/api/products/{self.product.id}/').status_code, 403)

        self.client.force_authenticate(self.admin)
        response = self.client.post('/api/products/', data)
        self.assertEqual(response.status_code, 201)
        address = f"/api/products/{response.data['id']}/"
        self.assertEqual(self.client.patch(address, {'price': '600'}).data['price'], '600.00')
        self.assertEqual(self.client.patch(address, {'price': '-5'}).status_code, 400)
        self.assertEqual(self.client.delete(address).status_code, 204)

    def test_category_rules(self):
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.post('/api/categories/', {'name': 'shirts'}).status_code, 400)
        self.assertEqual(self.client.delete(f'/api/categories/{self.category.id}/').status_code, 400)
        empty = self.client.post('/api/categories/', {'name': 'Shoes'})
        self.assertEqual(empty.status_code, 201)
        self.assertEqual(self.client.delete(f"/api/categories/{empty.data['id']}/").status_code, 204)

    # ---- Cart ----

    def test_cart(self):
        self.assertEqual(self.client.get('/api/cart/').status_code, 401)
        self.client.force_authenticate(self.customer)
        self.assertEqual(self.add_to_cart(size='').status_code, 400)
        self.assertEqual(self.add_to_cart(2).status_code, 201)
        self.assertEqual(self.add_to_cart(1).data['quantity'], 3)
        self.assertEqual(self.add_to_cart(3, size='S').status_code, 400)  # only 5 in stock

        item = CartItem.objects.get()
        address = f'/api/cart/{item.id}/'
        self.assertEqual(self.client.patch(address, {'quantity': 5}).status_code, 200)
        self.assertEqual(self.client.patch(address, {'quantity': 6}).status_code, 400)
        self.assertEqual(self.client.patch(address, {'quantity': 0}).status_code, 400)

        # Another customer cannot touch this cart.
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.delete(address).status_code, 404)
        self.client.force_authenticate(self.customer)
        self.assertEqual(self.client.delete(address).status_code, 204)

    def test_wishlist(self):
        self.client.force_authenticate(self.customer)
        for attempt in range(2):
            response = self.client.post('/api/wishlist/', {'product': self.product.id})
            self.assertEqual(response.status_code, 201)
        items = self.client.get('/api/wishlist/').data
        self.assertEqual(len(items), 1)
        address = f"/api/wishlist/{items[0]['id']}/"
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.delete(address).status_code, 404)
        self.client.force_authenticate(self.customer)
        self.assertEqual(self.client.delete(address).status_code, 204)

    # ---- Orders ----

    def test_place_order(self):
        self.client.force_authenticate(self.customer)
        self.assertEqual(self.client.post('/api/orders/', DELIVERY).status_code, 400)  # empty cart
        self.add_to_cart(2)
        self.assertEqual(self.client.post('/api/orders/', {**DELIVERY, 'phone': '123'}).status_code, 400)

        response = self.client.post('/api/orders/', {**DELIVERY, 'total': '1', 'status': 'Completed'})
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['total'], '2000.00')
        self.assertEqual(response.data['status'], 'Pending')
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 3)
        self.assertEqual(CartItem.objects.count(), 0)

        self.assertEqual(len(self.client.get('/api/orders/').data), 1)
        self.client.force_authenticate(self.other)
        self.assertEqual(len(self.client.get('/api/orders/').data), 0)

    def test_customer_cancels_order(self):
        self.client.force_authenticate(self.customer)
        self.add_to_cart(2)
        order_id = self.client.post('/api/orders/', DELIVERY).data['id']
        address = f'/api/orders/{order_id}/cancel/'

        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.post(address).status_code, 404)

        self.client.force_authenticate(self.customer)
        self.assertEqual(self.client.post(address).data['status'], 'Cancelled')
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 5)
        self.assertEqual(self.client.post(address).status_code, 400)  # already cancelled

        # An order the store is already preparing cannot be cancelled.
        self.add_to_cart(1)
        order_id = self.client.post('/api/orders/', DELIVERY).data['id']
        Order.objects.filter(id=order_id).update(status='Processing')
        self.assertEqual(self.client.post(f'/api/orders/{order_id}/cancel/').status_code, 400)

    def test_daily_sales(self):
        self.client.force_authenticate(self.customer)
        self.add_to_cart(2)
        self.client.post('/api/orders/', DELIVERY)
        self.client.force_authenticate(self.admin)
        days = self.client.get('/api/admin/dashboard/').data['daily_sales']
        self.assertEqual(len(days), 15)
        self.assertEqual((days[-1]['net_sales'], days[-1]['orders']), (2000, 1))
        self.assertEqual(days[0]['net_sales'], 0)

    def test_failed_order_changes_nothing(self):
        self.client.force_authenticate(self.customer)
        self.add_to_cart(5)
        Product.objects.update(stock=1)
        self.assertEqual(self.client.post('/api/orders/', DELIVERY).status_code, 400)
        self.assertEqual(Order.objects.count(), 0)
        self.assertEqual(CartItem.objects.count(), 1)

    def test_old_order_survives_product_delete(self):
        self.client.force_authenticate(self.customer)
        self.add_to_cart()
        self.client.post('/api/orders/', DELIVERY)
        self.product.delete()
        order = self.client.get('/api/orders/').data[0]
        self.assertEqual(order['items'][0]['product_name'], 'Blue Shirt')

    def test_admin_orders(self):
        self.client.force_authenticate(self.customer)
        self.add_to_cart(2)
        self.client.post('/api/orders/', DELIVERY)
        address = f'/api/admin/orders/{Order.objects.get().id}/'
        for url in ['/api/admin/orders/', '/api/admin/dashboard/', '/api/customers/']:
            self.assertEqual(self.client.get(url).status_code, 403)
        self.assertEqual(self.client.patch(address, {'status': 'Processing'}).status_code, 403)

        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.patch(address, {'status': 'Nonsense'}).status_code, 400)
        self.assertEqual(self.client.patch(address, {'status': 'Processing'}).status_code, 200)
        self.assertEqual(self.client.get('/api/admin/dashboard/').data['sales'], 2000)
        self.assertEqual(self.client.get('/api/customers/').data[1]['order_count'], 1)

        # Cancelling returns the stock, but only once.
        self.client.patch(address, {'status': 'Cancelled'})
        self.client.patch(address, {'status': 'Returned'})
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 5)
        self.assertEqual(self.client.patch(address, {'status': 'Pending'}).status_code, 400)
