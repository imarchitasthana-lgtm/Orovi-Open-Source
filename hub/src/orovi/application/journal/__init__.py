"""Phase 5 Journal application layer.

Public surface:

* :class:`JournalService` — the single entry point for autosave,
  today-page creation, calendar listing, FTS5 search and recent
  pagination. Owns the ``(profile_id, entry_date)`` uniqueness
  contract and the ``revision_id`` autosave PUT semantics.
* :class:`JournalExtractionPipeline` — fire-and-forget extraction
  that turns a saved journal entry into structured memory tuples
  via ``MemoryService.store``. Failures never bubble out of
  the autosave response.
* :class:`StaleRevisionError` — surfaced by ``JournalService.save_full``
  when a client PUTs a stale ``revision_id``. The route layer
  translates this to HTTP 409 with ``current_revision_id`` in the
  failure envelope ``details``.
"""

from orovi.application.journal.extraction_pipeline import (
    CATEGORY_TO_IMPORTANCE,
    CONCEPT_TO_CATEGORY,
    ExtractionStats,
    JournalExtractionPipeline,
)
from orovi.application.journal.journal_service import (
    JournalService,
    StaleRevisionError,
)

__all__ = [
    "CATEGORY_TO_IMPORTANCE",
    "CONCEPT_TO_CATEGORY",
    "ExtractionStats",
    "JournalExtractionPipeline",
    "JournalService",
    "StaleRevisionError",
]
