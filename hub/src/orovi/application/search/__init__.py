"""Global search application layer.

The hub owns search: the web command palette and search surfaces call
``GET /api/v1/search`` and never ship a client-side index of the
user's data. :class:`SearchService` indexes the entities the hub
already persists (tasks, goals, journal entries, AI conversations)
with a simple, store-portable substring scorer.
"""

from orovi.application.search.search_service import SearchService

__all__ = ["SearchService"]
