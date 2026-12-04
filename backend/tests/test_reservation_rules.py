from datetime import datetime, timedelta, timezone

import pytest

from app.exceptions.exceptions import InvalidReservationIntervalError
from app.utils.reservation_rules import MAX_RESERVATION_DAYS, validate_interval

NOW = datetime(2026, 12, 3, 12, 0, tzinfo=timezone.utc)


def test_valid_interval_passes():
    validate_interval(NOW + timedelta(days=1), NOW + timedelta(days=1, hours=2), now=NOW)


def test_naive_datetimes_are_treated_as_utc():
    start = (NOW + timedelta(days=1)).replace(tzinfo=None)
    validate_interval(start, start + timedelta(hours=1), now=NOW)


@pytest.mark.parametrize("delta", [timedelta(0), timedelta(hours=-1)])
def test_end_must_be_after_start(delta):
    start = NOW + timedelta(days=1)
    with pytest.raises(InvalidReservationIntervalError):
        validate_interval(start, start + delta, now=NOW)


def test_past_start_rejected():
    with pytest.raises(InvalidReservationIntervalError):
        validate_interval(NOW - timedelta(days=2), NOW - timedelta(days=2) + timedelta(hours=2), now=NOW)


def test_small_clock_skew_tolerated():
    validate_interval(NOW - timedelta(minutes=2), NOW + timedelta(hours=1), now=NOW)


def test_too_long_rejected():
    start = NOW + timedelta(days=1)
    with pytest.raises(InvalidReservationIntervalError):
        validate_interval(start, start + timedelta(days=MAX_RESERVATION_DAYS, hours=1), now=NOW)
    validate_interval(start, start + timedelta(days=MAX_RESERVATION_DAYS), now=NOW)


def test_expired_request_cannot_be_approved():
    from app.utils.reservation_rules import ensure_not_expired

    with pytest.raises(InvalidReservationIntervalError):
        ensure_not_expired(NOW - timedelta(hours=1), now=NOW)
    ensure_not_expired(NOW + timedelta(hours=1), now=NOW)
