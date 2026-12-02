"""Migration setup must work on fresh installs and preserve encoded credentials."""

from sqlalchemy import create_engine

from orovi.infrastructure.database.migration_urls import normalize_migration_url


def test_bare_postgres_url_loads_the_installed_driver_without_connecting():
    engine = create_engine(normalize_migration_url("postgresql://test:test@localhost/scratch"))
    assert engine.dialect.dbapi.__name__ == "psycopg2"
    engine.dispose()


def test_encoded_credentials_are_unchanged():
    url = "postgresql://test:p%40ss%25word@localhost:5432/scratch?sslmode=require"
    assert normalize_migration_url(url) == url.replace("postgresql://", "postgresql+psycopg2://", 1)


def test_explicit_driver_is_preserved():
    url = "postgresql+psycopg://test@localhost/scratch"
    assert normalize_migration_url(url) == url


def test_sqlite_target_is_preserved():
    url = "sqlite:////tmp/scratch.db"
    assert normalize_migration_url(url) == url
