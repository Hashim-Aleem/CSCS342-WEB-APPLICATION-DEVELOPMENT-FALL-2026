from django.urls import path

from . import views

urlpatterns = [
    path('auth/register/', views.RegisterView.as_view()),
    path('auth/login/', views.LoginView.as_view()),
    path('auth/logout/', views.LogoutView.as_view()),
    path('auth/change-password/', views.ChangePasswordView.as_view()),
    path('auth/profile/', views.ProfileView.as_view()),
    path('customers/', views.CustomerListView.as_view()),
]
