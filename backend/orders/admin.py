from django.contrib import admin

from .models import CartItem, Order, OrderItem, WishlistItem


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ['id', 'name', 'total', 'status', 'created_at']
    list_filter = ['status']
    inlines = [OrderItemInline]


admin.site.register(CartItem)
admin.site.register(WishlistItem)
