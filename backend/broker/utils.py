from django.contrib.auth.models import User
from broker.models import UserBrokerAccount


def is_user_demat_verified(user: User) -> bool:
    """Checks whether a user has an active, connected Demat Broker account."""
    if not user or not user.is_authenticated:
        return False
    return UserBrokerAccount.objects.filter(user=user, is_active=True).exists()


def get_user_demat_account(user: User):
    """Returns the primary active broker account for the user."""
    if not user or not user.is_authenticated:
        return None
    return UserBrokerAccount.objects.filter(user=user, is_active=True).first()
