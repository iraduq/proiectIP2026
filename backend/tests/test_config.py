import pytest

from app.config import DEFAULT_SECRET_KEY, Settings


def test_default_secret_allowed_in_development():
    Settings(environment="development", secret_key=DEFAULT_SECRET_KEY)


def test_default_secret_rejected_in_production():
    with pytest.raises(ValueError):
        Settings(environment="production", secret_key=DEFAULT_SECRET_KEY)


def test_short_secret_rejected_in_production():
    with pytest.raises(ValueError):
        Settings(environment="production", secret_key="scurt")


def test_custom_secret_accepted_in_production():
    Settings(environment="production", secret_key="x" * 40)
