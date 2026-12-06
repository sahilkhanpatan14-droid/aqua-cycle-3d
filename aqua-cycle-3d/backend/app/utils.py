"""Small shared helpers."""

import json
from datetime import datetime, timezone

from .models import User
from .simulation.assumptions import resolve_criteria


def naive_utc(value: datetime | None) -> datetime:
    """Normalise any datetime to naive UTC for SQLite storage."""
    if value is None:
        return datetime.now(timezone.utc).replace(tzinfo=None)
    if value.tzinfo is not None:
        return value.astimezone(timezone.utc).replace(tzinfo=None)
    return value


def user_criteria(user: User) -> dict:
    overrides = None
    if user.criteria_json:
        try:
            overrides = json.loads(user.criteria_json)
        except json.JSONDecodeError:
            overrides = None
    return resolve_criteria(overrides)
