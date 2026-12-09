from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Notification
from .serializers import NotificationSerializer


class NotificationListView(APIView):
    """React asks for this every 10 seconds (this is called polling)."""

    def get(self, request):
        mine = Notification.objects.filter(user=request.user)
        return Response({
            'unread': mine.filter(is_read=False).count(),
            'items': NotificationSerializer(mine[:15], many=True).data,
        })


class MarkReadView(APIView):
    def post(self, request):
        Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response(status=status.HTTP_204_NO_CONTENT)
