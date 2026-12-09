from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.db.models import Count, Q
from rest_framework import generics, status
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Profile
from .serializers import (
    ChangePasswordSerializer, CustomerSerializer, LoginSerializer, ProfileSerializer, RegisterSerializer,
)


def login_response(user, status_code=status.HTTP_200_OK):
    """Send the login token and user details to React."""
    Profile.objects.get_or_create(user=user)
    token, created = Token.objects.get_or_create(user=user)
    return Response({'token': token.key, 'user': ProfileSerializer(user).data}, status=status_code)


class RegisterView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return login_response(user, status.HTTP_201_CREATED)


class LoginView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # People log in with an email, so find that person's username first.
        email = serializer.validated_data['email']
        found_user = User.objects.filter(email__iexact=email).first()
        user = None
        if found_user is not None:
            user = authenticate(
                request,
                username=found_user.username,
                password=serializer.validated_data['password'],
            )

        if user is None:
            return Response({'detail': 'Incorrect email or password.'}, status=status.HTTP_400_BAD_REQUEST)
        return login_response(user)


class LogoutView(APIView):
    def post(self, request):
        # Deleting the token means it can never be used again.
        request.user.auth_token.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ChangePasswordView(APIView):
    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)

        # set_password hashes the new password.
        request.user.set_password(serializer.validated_data['new_password'])
        request.user.save()

        # Replace the token, so any other device is logged out.
        Token.objects.filter(user=request.user).delete()
        token = Token.objects.create(user=request.user)
        return Response({'token': token.key})


class ProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = ProfileSerializer
    http_method_names = ['get', 'patch']

    def get_object(self):
        Profile.objects.get_or_create(user=self.request.user)
        return self.request.user


class CustomerListView(generics.ListAPIView):
    permission_classes = [IsAdminUser]
    serializer_class = CustomerSerializer

    def get_queryset(self):
        customers = User.objects.filter(is_staff=False).select_related('profile')
        customers = customers.annotate(order_count=Count('orders')).order_by('-date_joined')

        search = self.request.query_params.get('search', '').strip()
        if search:
            customers = customers.filter(Q(first_name__icontains=search) | Q(email__icontains=search))
        return customers
