"""Accès à l'heure, isolé pour pouvoir être remplacé dans les tests."""

from datetime import date, datetime, timezone
from zoneinfo import ZoneInfo

from app.config import get_settings


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def today() -> date:
    """Date du jour dans le fuseau de l'application (une raclette du jour est encore « à venir »)."""
    return datetime.now(ZoneInfo(get_settings().app_timezone)).date()
