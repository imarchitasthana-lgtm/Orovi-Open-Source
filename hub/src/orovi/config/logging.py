"""Structured logging configuration."""

import logging
import sys
from typing import cast

import structlog


def configure_logging(log_level: str = "info") -> None:
    """Configure structured logging for the hub."""
    level = logging._nameToLevel.get(log_level.upper(), logging.INFO)

    logging.basicConfig(
        format="%(message)s",
        stream=sys.stdout,
        level=level,
    )

    structlog.configure(
        processors=[
            structlog.stdlib.filter_by_level,
            # Merge per-request ``request_id`` (set by
            # ``CorrelationIdMiddleware``) into every log entry so an
            # incident review can correlate all log lines emitted
            # inside one request without changing call sites.
            structlog.contextvars.merge_contextvars,
            structlog.stdlib.add_logger_name,
            structlog.stdlib.add_log_level,
            structlog.stdlib.PositionalArgumentsFormatter(),
            structlog.processors.TimeStamper(fmt="iso"),
            structlog.processors.StackInfoRenderer(),
            structlog.processors.format_exc_info,
            structlog.processors.UnicodeDecoder(),
            structlog.processors.JSONRenderer(),
        ],
        context_class=dict,
        logger_factory=structlog.stdlib.LoggerFactory(),
        wrapper_class=structlog.stdlib.BoundLogger,
        cache_logger_on_first_use=True,
    )


def get_logger(name: str) -> structlog.stdlib.BoundLogger:
    """Return a structlog logger with the given name."""
    return cast(structlog.stdlib.BoundLogger, structlog.get_logger(name))
