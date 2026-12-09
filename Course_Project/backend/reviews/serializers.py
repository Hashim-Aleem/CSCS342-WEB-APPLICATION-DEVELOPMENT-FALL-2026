from rest_framework import serializers

from .models import Review


class ReviewSerializer(serializers.ModelSerializer):
    customer = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = ['id', 'customer', 'rating', 'comment', 'created_at']

    def get_customer(self, review):
        # Show only the first name, to protect the customer's privacy.
        words = review.user.first_name.split()
        if words:
            return words[0]
        return 'Customer'
