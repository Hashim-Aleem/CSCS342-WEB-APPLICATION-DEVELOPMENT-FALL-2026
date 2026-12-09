from rest_framework.routers import DefaultRouter

from . import views

# The router makes all the list/add/view/edit/delete addresses for us.
router = DefaultRouter()
router.register('categories', views.CategoryViewSet, basename='category')
router.register('products', views.ProductViewSet, basename='product')

urlpatterns = router.urls
