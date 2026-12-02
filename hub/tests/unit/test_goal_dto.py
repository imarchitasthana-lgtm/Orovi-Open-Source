from datetime import date, datetime

from orovi.application.dto.goal_dto import serialize_date


def test_serialize_date_accepts_supabase_iso_date_string() -> None:
    assert serialize_date("2026-12-02") == datetime(2026, 12, 2)


def test_serialize_date_accepts_supabase_iso_datetime_string() -> None:
    assert serialize_date("2026-12-02T14:30:00+00:00") == datetime.fromisoformat(
        "2026-12-02T14:30:00+00:00"
    )


def test_serialize_date_accepts_native_date() -> None:
    assert serialize_date(date(2026, 12, 2)) == datetime(2026, 12, 2)
