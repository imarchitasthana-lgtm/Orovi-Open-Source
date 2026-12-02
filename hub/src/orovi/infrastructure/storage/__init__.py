"""Storage layer public surface.

The boundary contract lives here — application code that needs a
storage handle imports from this module. Anything else is an
internal detail of the storage subsystem and must not leak into
``orovi.application``.
"""

from __future__ import annotations

from orovi.infrastructure.storage.cache_store import (
    BulkCacheAdmin,
    CacheStore,
    NullCacheStore,
)
from orovi.infrastructure.storage.local_cache_admin import LocalCacheAdmin
from orovi.infrastructure.storage.local_cache_store import LocalCacheStore
from orovi.infrastructure.storage.local_table_store import LocalTableStore
from orovi.infrastructure.storage.models_registry import (
    TABLE_MODELS,
    coerce_record,
    column_to_dict,
    resolve_model,
)
from orovi.infrastructure.storage.supabase_table_store import SupabaseTableStore
from orovi.infrastructure.storage.table_store import TableStore

__all__ = [
    "TABLE_MODELS",
    "BulkCacheAdmin",
    "CacheStore",
    "LocalCacheAdmin",
    "LocalCacheStore",
    "LocalTableStore",
    "NullCacheStore",
    "SupabaseTableStore",
    "TableStore",
    "coerce_record",
    "column_to_dict",
    "resolve_model",
]
