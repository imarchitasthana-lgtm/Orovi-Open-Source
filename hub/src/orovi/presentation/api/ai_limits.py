"""Per-account cost limits for AI generation, in addition to process admission limits."""

from __future__ import annotations

import math
import time
from typing import Annotated

from fastapi import Depends, HTTPException, Request

from orovi.application.security.principal import Principal
from orovi.presentation.api.dependencies import get_current_principal


class AccountAILimiter:
    def __init__(self, per_minute: int = 20, burst: int = 5, capacity: int = 4096) -> None:
        self.rate = per_minute / 60
        self.burst = burst
        self.capacity = capacity
        self.accounts: dict[str, tuple[float, float]] = {}

    def check(self, account: str) -> None:
        now = time.monotonic()
        if account not in self.accounts and len(self.accounts) >= self.capacity:
            expiry = self.burst / self.rate
            self.accounts = {
                key: value for key, value in self.accounts.items() if now - value[1] < expiry
            }
            if len(self.accounts) >= self.capacity:
                raise HTTPException(
                    503, "AI is busy. Try again shortly.", headers={"Retry-After": "1"}
                )
        tokens, updated = self.accounts.get(account, (float(self.burst), now))
        tokens = min(self.burst, tokens + max(0, now - updated) * self.rate)
        if tokens < 1:
            self.accounts[account] = (tokens, now)
            retry = max(1, math.ceil((1 - tokens) / self.rate))
            raise HTTPException(
                429,
                {
                    "code": "ai_rate_limited",
                    "message": "You've reached the AI request limit. Try again shortly.",
                },
                headers={"Retry-After": str(retry)},
            )
        self.accounts[account] = (tokens - 1, now)


async def enforce_ai_rate_limit(
    request: Request, principal: Annotated[Principal, Depends(get_current_principal)]
) -> None:
    if not hasattr(request.app.state, "account_ai_limiter"):
        settings = request.app.state.container.settings
        request.app.state.account_ai_limiter = AccountAILimiter(
            settings.ai_requests_per_minute, settings.ai_request_burst
        )
    request.app.state.account_ai_limiter.check(str(principal.profile_id))
