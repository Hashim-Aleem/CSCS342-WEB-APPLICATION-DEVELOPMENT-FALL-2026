from django.urls import path

from . import views

urlpatterns = [
    path('cart/', views.CartView.as_view()),
    path('cart/<int:item_id>/', views.CartItemView.as_view()),
    path('wishlist/', views.WishlistView.as_view()),
    path('wishlist/<int:item_id>/', views.WishlistItemView.as_view()),
    path('orders/', views.OrderListView.as_view()),
    path('orders/<int:order_id>/cancel/', views.CancelOrderView.as_view()),
    path('admin/orders/', views.AdminOrderListView.as_view()),
    path('admin/orders/<int:order_id>/', views.AdminOrderView.as_view()),
    path('admin/dashboard/', views.DashboardView.as_view()),
]
