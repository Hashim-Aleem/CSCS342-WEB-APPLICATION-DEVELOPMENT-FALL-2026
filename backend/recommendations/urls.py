from django.urls import path

from . import views

urlpatterns = [
    path('recommendations/', views.RecommendationsView.as_view()),
    path('products/<int:product_id>/similar/', views.SimilarProductsView.as_view()),
    path('products/<int:product_id>/view/', views.RecordView.as_view()),
]
