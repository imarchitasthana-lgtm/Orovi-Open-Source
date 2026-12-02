"""Standard API response and error envelope.

Orovi commits (see API.md) to every JSON response being one of
two shapes::

    success:  {"data": <object>}
    failure:  {"error": {"code": <string>, "message": <string>,
                          "details": <object|null>}}

This module enforces that contract by:

* Providing helpers (``ok``, ``fail``) that wrap handler return values
  using the ``ApiResponse`` / ``ApiError`` Pydantic models.
* Registering FastAPI exception handlers so ``HTTPException``,
  ``RequestValidationError``, and unknown exceptions all emit the
  failure envelope.
"""

from __future__ import annotations

from collections.abc import Callable
from typing import Any, cast

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from orovi.config import get_logger

logger = get_logger(__name__)


class ApiError(BaseModel):
    """Failure envelope body."""

    code: str
    message: str
    details: Any | None = None


class ApiResponse(BaseModel):
    """Success envelope body."""

    data: Any


def ok(data: Any) -> dict[str, Any]:
    """Wrap a payload in the success envelope."""

    return ApiResponse(data=data).model_dump()


def fail(
    code: str,
    message: str,
    *,
    details: Any | None = None,
    http_status: int = status.HTTP_400_BAD_REQUEST,
) -> JSONResponse:
    """Build a failure-envelope ``JSONResponse``."""

    return JSONResponse(
        status_code=http_status,
        content={"error": ApiError(code=code, message=message, details=details).model_dump()},
    )


def _http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
    """Map ``HTTPException`` to the failure envelope.

    ``detail`` may be either a string or a structured payload produced
    by the caller. Strings become ``{"code": "http_error"}``; structured
    payloads keep their ``code`` / ``message`` / ``details`` keys.
    """

    raw_detail = exc.detail
    if isinstance(raw_detail, dict):
        code = str(raw_detail.get("code", "http_error"))
        message = str(raw_detail.get("message", raw_detail.get("detail", "Request failed")))
        details = raw_detail.get("details")
    else:
        code = "http_error"
        message = str(raw_detail) if raw_detail is not None else "Request failed"
        details = None

    body = ApiError(code=code, message=message, details=details).model_dump()
    return JSONResponse(status_code=exc.status_code, content={"error": body})


def _validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    """Map Pydantic validation errors to the failure envelope."""

    # ``jsonable_encoder`` is required: a custom field validator that
    # raises ``ValueError`` puts the exception *object* in ``ctx.error``,
    # which is not JSON-serializable and would otherwise turn a clean
    # 422 into a 500-class TypeError at response time.
    body = ApiError(
        code="validation_error",
        message="Request payload failed validation",
        details=jsonable_encoder(
            [{k: e[k] for k in ("loc", "msg", "type") if k in e} for e in exc.errors()]
            if request.url.path.startswith("/api/v1/ai/key")
            else exc.errors()
        ),
    ).model_dump()
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"error": body},
    )


def _unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Catch-all for unexpected errors so the contract is never broken."""

    logger.exception("unhandled_exception", path=request.url.path)
    body = ApiError(
        code="internal_error",
        message="An unexpected error occurred",
        details=None,
    ).model_dump()
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"error": body},
    )


def install_exception_handlers(app: FastAPI) -> None:
    """Register handlers so all responses follow the contract.

    Starlette's ``add_exception_handler`` wants
    ``Callable[[Request, Exception], Response]``; our inner handlers
    are stricter (``HTTPException`` / ``RequestValidationError``).
    The dispatch is class-based, so the runtime contract is satisfied
    even though mypy sees a wider type. ``cast`` keeps mypy happy
    without losing the specific exception handling inside.
    """

    exception_handler: Callable[[Request, Exception], JSONResponse] = cast(
        Callable[[Request, Exception], JSONResponse], _http_exception_handler
    )
    app.add_exception_handler(HTTPException, exception_handler)
    app.add_exception_handler(
        RequestValidationError,
        cast(Callable[[Request, Exception], JSONResponse], _validation_exception_handler),
    )
    app.add_exception_handler(Exception, _unhandled_exception_handler)


__all__ = [
    "ApiError",
    "ApiResponse",
    "fail",
    "install_exception_handlers",
    "ok",
]
