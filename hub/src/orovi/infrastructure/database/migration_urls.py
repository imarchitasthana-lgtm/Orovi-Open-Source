"""Keep migration URLs bound to the Postgres driver declared by this project."""


def normalize_migration_url(url: str) -> str:
    """Keep credentials intact and preserve any explicitly selected driver."""
    for scheme in ("postgresql://", "postgres://"):
        if url.startswith(scheme):
            return "postgresql+psycopg2://" + url.removeprefix(scheme)
    return url
