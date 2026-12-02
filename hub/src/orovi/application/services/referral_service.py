"""Referral service for waitlist viral loop."""

from __future__ import annotations

import secrets
import string
from datetime import datetime
from typing import Any

from orovi.infrastructure.storage.table_store import TableStore


class ReferralService:
    """Handles referral code generation, tracking, and viral mechanics."""

    def __init__(self, store: TableStore):
        self.store = store

    def generate_code(self, length: int = 16) -> str:
        """Generate a unique referral code."""
        alphabet = string.ascii_uppercase + string.digits
        # Avoid confusing chars
        alphabet = alphabet.replace("O", "").replace("0", "").replace("I", "").replace("1", "")
        return "".join(secrets.choice(alphabet) for _ in range(length))

    async def create_referral_code(self, profile_id: str, household_id: str) -> str:
        """Create or get existing referral code for a user."""
        # Check if user already has a code
        existing = await self.store.list("referral_codes", filters={"profile_id": profile_id})
        if existing:
            return str(existing[0]["code"])

        # Generate unique code
        for _ in range(10):
            code = self.generate_code()
            conflict = await self.store.list("referral_codes", filters={"code": code})
            if not conflict:
                await self.store.insert(
                    "referral_codes",
                    {
                        "code": code,
                        "profile_id": profile_id,
                        "household_id": household_id,
                        "created_at": datetime.utcnow().isoformat(),
                        "uses_count": 0,
                    },
                )
                return code

        raise RuntimeError("Failed to generate unique referral code")

    async def record_signup_with_referral(
        self,
        email: str,
        household_id: str,
        referral_code: str | None = None,
        *,
        name: str | None = None,
        preferred_theme: str | None = None,
    ) -> dict[str, Any]:
        """Record waitlist signup with optional referral attribution."""
        # Check if email already exists
        existing = await self.store.list(
            "beta_waitlist", filters={"email": email, "household_id": household_id}
        )

        if existing:
            # Already registered - return existing info
            row = existing[0]
            return {
                "already_registered": True,
                "referral_code": row.get("referral_code"),
                "position": row.get("position"),
                "premium_code": row.get("premium_code"),
                "premium_months": row.get("premium_months", 0),
                "referred_by": row.get("referred_by"),
            }

        # Determine position (next in line)
        all_waitlist = await self.store.list(
            "beta_waitlist", filters={"household_id": household_id}
        )
        max_pos = max([w.get("position", 0) for w in all_waitlist], default=0)
        position = max_pos + 1

        # Generate referral code for new user
        # Use email as pseudo-profile_id for now
        new_referral_code = await self.create_referral_code(email, household_id)

        # Apply referral bonus if valid code provided
        referred_by_profile_id = None
        premium_months = 1  # Base: 1 month Premium for early signup
        premium_code = self.generate_code(12).lower()

        if referral_code:
            referrer = await self.store.list("referral_codes", filters={"code": referral_code})
            if referrer:
                referrer_profile_id = referrer[0]["profile_id"]
                referrer_uses = referrer[0]["uses_count"]

                # Referrer gets +1 month per referral (capped at 12)
                if referrer_uses < 12:
                    # Update referrer's uses count
                    await self.store.update(
                        "referral_codes",
                        referrer[0]["id"],
                        {
                            "uses_count": referrer_uses + 1,
                        },
                    )
                    referred_by_profile_id = referrer_profile_id
                    premium_months += 1  # Referrer bonus

        # Insert waitlist entry
        await self.store.insert(
            "beta_waitlist",
            {
                "email": email,
                "name": name,
                "preferred_theme": preferred_theme,
                "household_id": household_id,
                "referral_code": new_referral_code,
                "referred_by": referred_by_profile_id,
                "position": position,
                "premium_code": premium_code,
                "premium_months": premium_months,
                "created_at": datetime.utcnow().isoformat(),
                "status": "pending",
            },
        )

        # If referred by someone, also bump referrer's position up (viral mechanic)
        if referred_by_profile_id:
            referrer_waitlist = await self.store.list(
                "beta_waitlist", filters={"email": referred_by_profile_id}
            )
            if referrer_waitlist:
                referrer_entry = referrer_waitlist[0]
                if referrer_entry.get("position", 0) > 1:
                    await self.store.update(
                        "beta_waitlist",
                        referrer_entry["id"],
                        {
                            "position": referrer_entry["position"] - 1,
                        },
                    )

        return {
            "already_registered": False,
            "referral_code": new_referral_code,
            "position": position,
            "premium_code": premium_code,
            "premium_months": premium_months,
            "referred_by": referred_by_profile_id,
        }

    async def get_referral_stats(self, profile_id: str) -> dict[str, Any]:
        """Get referral stats for a user."""
        code_rows = await self.store.list("referral_codes", filters={"profile_id": profile_id})

        if not code_rows:
            return {"code": None, "uses": 0, "premium_months_earned": 0}

        code = code_rows[0]["code"]
        uses = code_rows[0]["uses_count"]

        # Count how many referred users actually joined
        referred = await self.store.list("beta_waitlist", filters={"referred_by": profile_id})

        return {
            "code": code,
            "uses": uses,
            "referred_count": len(referred),
            "premium_months_earned": min(uses, 12),
            "invite_link": f"https://orovi-beta.vercel.app/waitlist?ref={code}",
        }
