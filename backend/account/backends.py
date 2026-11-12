from django.contrib.auth.backends import ModelBackend
from django.contrib.auth.models import User
from django.db.models import Q
from account.models import Customer


class EmailOrPhoneModelBackend(ModelBackend):
    """
    Custom authentication backend that allows users to authenticate
    using their Email address, Phone number, or Username.
    """
    def authenticate(self, request, username=None, password=None, **kwargs):
        if username is None:
            username = kwargs.get('email') or kwargs.get('phone')

        if not username or not password:
            return None

        username = str(username).strip()

        # Query user matching email, username, or linked Customer phone number
        user = User.objects.filter(
            Q(email__iexact=username) |
            Q(username__iexact=username) |
            Q(customer__phone=username)
        ).first()

        if user and user.check_password(password) and self.user_can_authenticate(user):
            return user
        return None
