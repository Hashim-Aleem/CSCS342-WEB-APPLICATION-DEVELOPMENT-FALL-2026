from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from rest_framework import serializers

from .models import Profile
from .validators import phone_validator


class RegisterSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=100)
    email = serializers.EmailField(max_length=150)
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    confirm_password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_email(self, value):
        value = value.lower()
        # We save the email as the username too, so check both columns.
        email_used = User.objects.filter(email__iexact=value).exists()
        username_used = User.objects.filter(username__iexact=value).exists()
        if email_used or username_used:
            raise serializers.ValidationError('An account with this email already exists.')
        return value

    def validate(self, data):
        if data['password'] != data['confirm_password']:
            raise serializers.ValidationError({'confirm_password': 'Passwords do not match.'})

        # Use Django's password rules (length, common passwords, and so on).
        user = User(username=data['email'], email=data['email'], first_name=data['name'])
        try:
            validate_password(data['password'], user)
        except DjangoValidationError as error:
            raise serializers.ValidationError({'password': error.messages})
        return data

    @transaction.atomic
    def create(self, data):
        # create_user hashes the password. It is never saved as plain text.
        user = User.objects.create_user(
            username=data['email'],
            email=data['email'],
            password=data['password'],
            first_name=data['name'],
        )
        Profile.objects.create(user=user)
        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(trim_whitespace=False)


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(trim_whitespace=False)
    new_password = serializers.CharField(trim_whitespace=False)
    confirm_password = serializers.CharField(trim_whitespace=False)

    def validate(self, data):
        user = self.context['request'].user
        if not user.check_password(data['current_password']):
            raise serializers.ValidationError({'current_password': ['Your current password is incorrect.']})
        if data['new_password'] != data['confirm_password']:
            raise serializers.ValidationError({'confirm_password': ['The new passwords do not match.']})
        if data['new_password'] == data['current_password']:
            raise serializers.ValidationError({'new_password': ['Choose a password you are not using now.']})
        try:
            validate_password(data['new_password'], user)
        except DjangoValidationError as error:
            raise serializers.ValidationError({'new_password': error.messages})
        return data


class ProfileSerializer(serializers.Serializer):
    """Reads and updates the logged-in user's details. Email and admin status are read-only."""

    id = serializers.IntegerField(read_only=True)
    email = serializers.EmailField(read_only=True)
    is_admin = serializers.BooleanField(source='is_staff', read_only=True)
    name = serializers.CharField(source='first_name', max_length=100)
    phone = serializers.CharField(source='profile.phone', allow_blank=True, validators=[phone_validator])
    city = serializers.CharField(source='profile.city', allow_blank=True, max_length=60)
    address = serializers.CharField(source='profile.address', allow_blank=True, max_length=300)

    @transaction.atomic
    def update(self, user, data):
        profile_data = data.pop('profile', {})
        user.first_name = data.get('first_name', user.first_name)
        user.save()

        profile = user.profile
        for field, value in profile_data.items():
            setattr(profile, field, value)
        profile.save()
        return user


class CustomerSerializer(serializers.ModelSerializer):
    """One row in the admin's customer list."""

    name = serializers.CharField(source='first_name')
    phone = serializers.CharField(source='profile.phone', default='')
    city = serializers.CharField(source='profile.city', default='')
    order_count = serializers.IntegerField()

    class Meta:
        model = User
        fields = ['id', 'name', 'email', 'phone', 'city', 'date_joined', 'order_count']
