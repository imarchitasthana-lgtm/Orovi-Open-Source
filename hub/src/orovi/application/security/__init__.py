"""Application-layer security primitives for Orovi.

This package hosts the cross-cutting auth types that live between
``infrastructure/security`` (raw JWT verification) and the FastAPI
dependencies in ``presentation/api``. It deliberately does NOT live in
``domain/`` because the Principal is wire-format / session state, not
a domain entity with business behaviour.
"""

from orovi.application.security.principal import (
    Principal,
    PrincipalKind,
    decode_any_token,
)

__all__ = ["Principal", "PrincipalKind", "decode_any_token"]
