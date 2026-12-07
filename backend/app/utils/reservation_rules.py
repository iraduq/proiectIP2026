"""Reguli de validare a intervalului unei rezervări (independente de DB)."""
from datetime import datetime, timedelta, timezone

from app.exceptions.exceptions import InvalidReservationIntervalError

MAX_RESERVATION_DAYS = 30
START_TOLERANCE = timedelta(minutes=5)


def _aware(value: datetime) -> datetime:
    return value if value.tzinfo else value.replace(tzinfo=timezone.utc)


def validate_interval(start: datetime, end: datetime, now: datetime | None = None) -> None:
    """Ridică InvalidReservationIntervalError dacă intervalul nu este acceptabil."""
    now = now or datetime.now(timezone.utc)
    start, end = _aware(start), _aware(end)
    if end <= start:
        raise InvalidReservationIntervalError("Data de sfârșit trebuie să fie ulterioară datei de început.")
    if start < now - START_TOLERANCE:
        raise InvalidReservationIntervalError("Nu se pot face rezervări în trecut.")
    if end - start > timedelta(days=MAX_RESERVATION_DAYS):
        raise InvalidReservationIntervalError(
            f"Durata maximă a unei rezervări este de {MAX_RESERVATION_DAYS} de zile."
        )


def ensure_not_expired(end: datetime, now: datetime | None = None) -> None:
    """O cerere al cărei interval s-a încheiat nu mai poate fi aprobată."""
    if _aware(end) <= (now or datetime.now(timezone.utc)):
        raise InvalidReservationIntervalError(
            "Intervalul cererii a trecut deja, deci nu mai poate fi aprobată. Respinge cererea."
        )
