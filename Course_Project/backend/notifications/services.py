"""Creates notifications. The orders app calls these functions."""

from django.contrib.auth.models import User

from .models import Notification


def notify_admins_of_new_order(order):
    for admin in User.objects.filter(is_staff=True, is_active=True):
        Notification.objects.create(
            user=admin, order=order, message=f'New order {order.number} from {order.name}.',
        )


def notify_admins_of_cancelled_order(order):
    for admin in User.objects.filter(is_staff=True, is_active=True):
        Notification.objects.create(
            user=admin, order=order, message=f'Order {order.number} was cancelled by the customer.',
        )


def notify_customer_of_status(order):
    Notification.objects.create(
        user=order.user, order=order, message=f'Your order {order.number} is now {order.status}.',
    )
