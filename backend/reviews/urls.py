from django.urls import path

from . import views

urlpatterns = [
    path('products/<int:product_id>/reviews/', views.ProductReviewsView.as_view()),
    path('reviews/<int:review_id>/', views.ReviewView.as_view()),
]
