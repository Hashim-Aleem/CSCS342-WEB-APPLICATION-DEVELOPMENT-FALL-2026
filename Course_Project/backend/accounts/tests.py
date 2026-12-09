from django.contrib.auth.models import User
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

OLD = 'Strong-Pass-482'
NEW = 'Better-Pass-913'


class ChangePasswordTest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user('ali@example.com', 'ali@example.com', OLD)
        self.token = Token.objects.create(user=self.user)
        self.client.credentials(HTTP_AUTHORIZATION='Token ' + self.token.key)

    def change(self, current, new, confirm):
        data = {'current_password': current, 'new_password': new, 'confirm_password': confirm}
        return self.client.post('/api/auth/change-password/', data)

    def test_wrong_details(self):
        self.assertIn('current_password', self.change('wrong', NEW, NEW).data)
        self.assertIn('confirm_password', self.change(OLD, NEW, 'different').data)
        self.assertIn('new_password', self.change(OLD, '123', '123').data)
        self.assertIn('new_password', self.change(OLD, OLD, OLD).data)

    def test_change(self):
        response = self.change(OLD, NEW, NEW)
        self.assertEqual(response.status_code, 200)
        # The old token stops working, and the new one works.
        self.assertEqual(self.client.get('/api/auth/profile/').status_code, 401)
        self.client.credentials(HTTP_AUTHORIZATION='Token ' + response.data['token'])
        self.assertEqual(self.client.get('/api/auth/profile/').status_code, 200)
        self.client.credentials()
        login = {'email': 'ali@example.com', 'password': NEW}
        self.assertEqual(self.client.post('/api/auth/login/', login).status_code, 200)

    def test_needs_login(self):
        self.client.credentials()
        self.assertEqual(self.change(OLD, NEW, NEW).status_code, 401)
