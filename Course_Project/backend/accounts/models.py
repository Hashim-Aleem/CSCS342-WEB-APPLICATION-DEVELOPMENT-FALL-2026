from django.conf import settings
from django.db import models


class Profile(models.Model):
    """Extra customer details. Django's own User table keeps the name, email and hashed password."""

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='profile')
    phone = models.CharField(max_length=11, blank=True)
    city = models.CharField(max_length=60, blank=True)
    address = models.CharField(max_length=300, blank=True)

    def __str__(self):
        return f'Profile of {self.user.username}'
