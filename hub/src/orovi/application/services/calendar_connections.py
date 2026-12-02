"""Calendar connections — external calendar sync (Google, Microsoft, CalDAV, ICS).

Supports two-way sync:
- Read: imports external events as calendar_events
- Write: creates focus sessions as calendar blocks in external calendar
"""

import base64
import hashlib
import json
import secrets
import uuid
from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from typing import Any, cast
from urllib.parse import urlencode, urlparse
from zoneinfo import ZoneInfo

from cryptography.fernet import Fernet
from fastapi import HTTPException
from icalendar import Calendar as ICalCalendar

from orovi.application.services.record_service import RecordService
from orovi.infrastructure.storage.table_store import TableStore

PROVIDERS = {
    "google": {
        "authorize": "https://accounts.google.com/o/oauth2/v2/auth",
        "token": "https://oauth2.googleapis.com/token",
        "scope": "https://www.googleapis.com/auth/calendar",
    },
    "microsoft": {
        "authorize": "https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
        "token": "https://login.microsoftonline.com/common/oauth2/v2.0/token",
        "scope": "offline_access https://graph.microsoft.com/Calendars.ReadWrite",
    },
}


def dt(value: Any) -> datetime:
    result = (
        datetime.fromisoformat(value.replace("Z", "+00:00")) if isinstance(value, str) else value
    )
    return result.replace(tzinfo=UTC) if result.tzinfo is None else result.astimezone(UTC)


def utc_now() -> datetime:
    return datetime.now(UTC)


class CalendarConnections:
    def __init__(self, store: TableStore, settings: Any, client: Any) -> None:
        self.store, self.settings, self.client = store, settings, client
        self.records = RecordService(store)

    def config(self, provider: str) -> tuple[str | None, str | None]:
        if provider not in PROVIDERS:
            raise HTTPException(404, "Unknown calendar provider")
        prefix = "google" if provider == "google" else "microsoft"
        return getattr(self.settings, f"{prefix}_calendar_client_id"), getattr(
            self.settings, f"{prefix}_calendar_client_secret"
        )

    def ready(self, provider: str) -> bool:
        if provider in ("caldav", "ics"):
            return True  # CalDAV/ICS don't need OAuth config
        identity, secret = self.config(provider)
        public = self.settings.calendar_public_url or ""
        url = urlparse(public)
        if url.scheme != "https" and not (
            url.scheme == "http" and url.hostname in {"localhost", "127.0.0.1"}
        ):
            return False
        try:
            Fernet((self.settings.calendar_token_encryption_key or "").encode())
        except (ValueError, TypeError):
            return False
        return bool(identity and secret and not url.username and not url.query and not url.fragment)

    def cipher(self) -> Fernet:
        return Fernet(self.settings.calendar_token_encryption_key.encode())

    def callback_url(self, provider: str) -> str:
        base = self.settings.calendar_public_url.rstrip("/")
        return f"{base}/api/v1/calendar-connections/callback/{provider}"

    async def status(self, owner: uuid.UUID) -> dict[str, Any]:
        rows = await self.store.list("calendar_connections", filters={"profile_id": owner})
        configured_providers = []
        for name in (*PROVIDERS.keys(), "caldav", "ics"):
            configured_providers.append({"provider": name, "configured": self.ready(name)})
        return {
            "providers": configured_providers,
            "connections": [
                {
                    "id": str(row["id"]),
                    "provider": row["provider"],
                    "display_name": row.get("display_name"),
                    "sync_enabled": row.get("sync_enabled", True),
                    "read_only": row.get("read_only", False),
                    "external_calendar_ids": row.get("external_calendar_ids", []),
                    "last_synced_at": row.get("last_synced_at"),
                    "status": row.get("status", "connected"),
                    "last_error": row.get("last_error"),
                }
                for row in rows
            ],
        }

    async def create_connection(
        self,
        owner: uuid.UUID,
        household: uuid.UUID,
        provider: str,
        config: dict[str, Any] | None,
        display_name: str | None,
        read_only: bool,
        external_calendar_ids: list[str],
    ) -> dict[str, Any]:
        if provider in ("google", "microsoft"):
            return await self._start_oauth(owner, household, provider)
        elif provider == "caldav":
            return await self._create_caldav_connection(
                owner, household, config, display_name, read_only, external_calendar_ids
            )
        elif provider == "ics":
            return await self._create_ics_connection(
                owner, household, config, display_name, read_only
            )
        else:
            raise HTTPException(404, "Unknown calendar provider")

    async def _start_oauth(
        self, owner: uuid.UUID, household: uuid.UUID, provider: str
    ) -> dict[str, Any]:
        if not self.ready(provider):
            raise HTTPException(503, "This calendar provider has not been configured yet.")
        for pending in await self.store.list(
            "product_records", filters={"profile_id": owner, "kind": "calendar_oauth"}
        ):
            if dt(pending["payload"]["expires_at"]) < utc_now() or pending["payload"].get("used"):
                await self.store.purge("product_records", pending["id"])
        identity = uuid.uuid4()
        state = f"{identity}.{secrets.token_urlsafe(32)}"
        verifier = secrets.token_urlsafe(48)
        await self.records.create(
            owner,
            "calendar_oauth",
            {
                "provider": provider,
                "household_id": str(household),
                "state_hash": hashlib.sha256(state.encode()).hexdigest(),
                "verifier": self.cipher().encrypt(verifier.encode()).decode(),
                "used": False,
                "expires_at": (utc_now() + timedelta(minutes=10)).isoformat(),
            },
            identity,
        )
        params = {
            "client_id": self.config(provider)[0],
            "redirect_uri": self.callback_url(provider),
            "response_type": "code",
            "scope": PROVIDERS[provider]["scope"],
            "state": state,
            "code_challenge": base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest())
            .decode()
            .rstrip("="),
            "code_challenge_method": "S256",
        }
        if provider == "google":
            params.update(access_type="offline", prompt="consent")
        return {"authorization_url": PROVIDERS[provider]["authorize"] + "?" + urlencode(params)}

    async def _create_caldav_connection(
        self,
        owner: uuid.UUID,
        household: uuid.UUID,
        config: dict[str, Any] | None,
        display_name: str | None,
        read_only: bool,
        external_calendar_ids: list[str],
    ) -> dict[str, Any]:
        if (
            not config
            or not config.get("url")
            or not config.get("username")
            or not config.get("password")
        ):
            raise HTTPException(400, "CalDAV requires url, username, and password")
        credentials = self.cipher().encrypt(json.dumps(config).encode()).decode()
        row = await self.store.insert(
            "calendar_connections",
            {
                "profile_id": owner,
                "household_id": household,
                "provider": "caldav",
                "credentials": credentials,
                "display_name": display_name or config.get("url"),
                "sync_enabled": True,
                "read_only": read_only,
                "external_calendar_ids": external_calendar_ids,
                "status": "connected",
            },
        )
        # Do initial sync
        await self.sync(owner, row["id"])
        return {"id": str(row["id"]), "status": "connected"}

    async def _create_ics_connection(
        self,
        owner: uuid.UUID,
        household: uuid.UUID,
        config: dict[str, Any] | None,
        display_name: str | None,
        read_only: bool,
    ) -> dict[str, Any]:
        if not config or not config.get("url"):
            raise HTTPException(400, "ICS requires url")
        credentials = self.cipher().encrypt(json.dumps(config).encode()).decode()
        row = await self.store.insert(
            "calendar_connections",
            {
                "profile_id": owner,
                "household_id": household,
                "provider": "ics",
                "credentials": credentials,
                "display_name": display_name or config.get("url"),
                "sync_enabled": True,
                "read_only": True,  # ICS is typically read-only
                "external_calendar_ids": [],
                "status": "connected",
            },
        )
        await self.sync(owner, row["id"])
        return {"id": str(row["id"]), "status": "connected"}

    async def callback(self, provider: str, state: str, code: str) -> None:
        if provider not in ("google", "microsoft"):
            raise HTTPException(400, "OAuth callback only for Google/Microsoft")
        if not self.ready(provider):
            raise HTTPException(503, "This provider has not been configured.")
        try:
            identity = uuid.UUID(state.split(".")[0])
        except (ValueError, AttributeError) as exc:
            raise HTTPException(400, "Invalid connection request") from exc
        row = await self.store.get("product_records", identity)
        if not row or row["kind"] != "calendar_oauth":
            raise HTTPException(400, "Invalid connection request")
        pending = row["payload"]
        if (
            pending["provider"] != provider
            or pending["used"]
            or dt(pending["expires_at"]) < utc_now()
            or not secrets.compare_digest(
                pending["state_hash"], hashlib.sha256(state.encode()).hexdigest()
            )
        ):
            raise HTTPException(400, "Connection request expired or was already used.")
        claimed = await self.store.update(
            "product_records",
            identity,
            {"payload": {**pending, "used": True}},
            where={"sync_version": row["sync_version"]},
        )
        if claimed is None:
            raise HTTPException(400, "Connection request was already used.")
        response = await self.client.post(
            PROVIDERS[provider]["token"],
            data={
                "client_id": self.config(provider)[0],
                "client_secret": self.config(provider)[1],
                "redirect_uri": self.callback_url(provider),
                "grant_type": "authorization_code",
                "code": code,
                "code_verifier": self.cipher().decrypt(pending["verifier"].encode()).decode(),
            },
            timeout=30,
        )
        if response.status_code != 200:
            raise HTTPException(
                502, "The calendar provider couldn't finish connecting. Try connecting again."
            )
        tokens = response.json()
        if not tokens.get("access_token") or not tokens.get("refresh_token"):
            raise HTTPException(
                502, "The provider didn't grant ongoing calendar access. Try connecting again."
            )
        tokens["expires_at"] = (
            utc_now() + timedelta(seconds=int(tokens.get("expires_in", 3600)))
        ).isoformat()
        await self.store.insert(
            "calendar_connections",
            {
                "profile_id": uuid.UUID(str(row["profile_id"])),
                "household_id": uuid.UUID(pending["household_id"]),
                "provider": provider,
                "credentials": self.cipher().encrypt(json.dumps(tokens).encode()).decode(),
                "display_name": None,
                "sync_enabled": True,
                "read_only": False,
                "external_calendar_ids": [],
                "status": "connected",
            },
        )
        await self.store.purge("product_records", identity)

    async def get_connection(self, owner: uuid.UUID, identity: uuid.UUID) -> dict[str, Any]:
        row = await self.store.get("calendar_connections", identity)
        if not row or str(row.get("profile_id", "")) != str(owner):
            raise HTTPException(404, "Connection not found")
        return row

    async def update_connection(
        self,
        owner: uuid.UUID,
        identity: uuid.UUID,
        display_name: str | None = None,
        sync_enabled: bool | None = None,
        read_only: bool | None = None,
        external_calendar_ids: list[str] | None = None,
    ) -> dict[str, Any]:
        row = await self.get_connection(owner, identity)
        updates: dict[str, Any] = {}
        if display_name is not None:
            updates["display_name"] = display_name
        if sync_enabled is not None:
            updates["sync_enabled"] = sync_enabled
        if read_only is not None:
            updates["read_only"] = read_only
        if external_calendar_ids is not None:
            updates["external_calendar_ids"] = external_calendar_ids
        if not updates:
            return row
        saved = await self.store.update("calendar_connections", identity, updates)
        if saved is None:
            raise HTTPException(409, "Connection changed. Try again.")
        return saved

    async def token(self, row: dict[str, Any]) -> str:
        if row["provider"] in ("caldav", "ics"):
            raise HTTPException(400, "Token access not applicable for this provider")
        tokens = json.loads(self.cipher().decrypt(row["credentials"].encode()))
        if dt(tokens["expires_at"]) > utc_now() + timedelta(minutes=1):
            return str(tokens["access_token"])
        provider = row["provider"]
        response = await self.client.post(
            PROVIDERS[provider]["token"],
            data={
                "client_id": self.config(provider)[0],
                "client_secret": self.config(provider)[1],
                "grant_type": "refresh_token",
                "refresh_token": tokens["refresh_token"],
            },
            timeout=30,
        )
        if response.status_code != 200:
            raise HTTPException(
                409, "Calendar access expired. Disconnect and reconnect this account."
            )
        updated = response.json()
        tokens.update(updated)
        tokens["expires_at"] = (
            utc_now() + timedelta(seconds=int(updated.get("expires_in", 3600)))
        ).isoformat()
        encrypted = self.cipher().encrypt(json.dumps(tokens).encode()).decode()
        saved = await self.store.update(
            "calendar_connections",
            row["id"],
            {"credentials": encrypted},
            where={"sync_version": row["sync_version"]},
        )
        if saved is None:
            raise HTTPException(409, "Connection changed. Try syncing again.")
        row.update(saved)
        return str(tokens["access_token"])

    def _decrypt_credentials(self, row: dict[str, Any]) -> dict[str, Any]:
        return dict(json.loads(self.cipher().decrypt(row["credentials"].encode())))

    async def fetch_events(
        self, provider: str, credentials: dict[str, Any], beginning: datetime, end: datetime
    ) -> list[dict[str, Any]]:
        if provider == "google":
            return await self._fetch_google_events(credentials, beginning, end)
        elif provider == "microsoft":
            return await self._fetch_microsoft_events(credentials, beginning, end)
        elif provider == "caldav":
            return await self._fetch_caldav_events(credentials, beginning, end)
        elif provider == "ics":
            return await self._fetch_ics_events(credentials, beginning, end)
        else:
            raise HTTPException(400, f"Unknown provider: {provider}")

    async def _fetch_google_events(
        self, tokens: dict[str, Any], beginning: datetime, end: datetime
    ) -> list[dict[str, Any]]:
        headers = {"Authorization": f"Bearer {tokens['access_token']}"}
        url = "https://www.googleapis.com/calendar/v3/calendars/primary/events"
        params = {
            "timeMin": beginning.isoformat(),
            "timeMax": end.isoformat(),
            "singleEvents": "true",
            "showDeleted": "true",
            "maxResults": 2500,
        }
        events = []
        for _ in range(20):
            response = await self.client.get(url, headers=headers, params=params, timeout=30)
            if response.status_code != 200:
                raise HTTPException(502, "Couldn't read Google Calendar. Try again or reconnect.")
            body = response.json()
            batch = body.get("items", [])
            for event in batch:
                for boundary in ("start", "end"):
                    if event.get(boundary, {}).get("date") and body.get("timeZone"):
                        event[boundary].setdefault("timeZone", body["timeZone"])
            events.extend(batch)
            page = body.get("nextPageToken")
            if not page:
                return events
            params["pageToken"] = page
        raise HTTPException(502, "Calendar too large for one sync.")

    async def _fetch_microsoft_events(
        self, tokens: dict[str, Any], beginning: datetime, end: datetime
    ) -> list[dict[str, Any]]:
        headers = {"Authorization": f"Bearer {tokens['access_token']}"}
        url = "https://graph.microsoft.com/v1.0/me/calendarView"
        params = {
            "startDateTime": beginning.isoformat(),
            "endDateTime": end.isoformat(),
            "$top": 1000,
        }
        headers["Prefer"] = 'outlook.timezone="UTC", IdType="ImmutableId"'
        events = []
        for _ in range(20):
            response = await self.client.get(url, headers=headers, params=params, timeout=30)
            if response.status_code != 200:
                raise HTTPException(
                    502, "Couldn't read Microsoft Calendar. Try again or reconnect."
                )
            body = response.json()
            batch = body.get("value", [])
            events.extend(batch)
            following = body.get("@odata.nextLink")
            if not following:
                return events
            if not following.startswith("https://graph.microsoft.com/v1.0/"):
                raise HTTPException(502, "Unexpected provider pagination link")
            url, params = str(following), {}
        raise HTTPException(502, "Calendar too large for one sync.")

    async def _fetch_caldav_events(
        self, config: dict[str, Any], beginning: datetime, end: datetime
    ) -> list[dict[str, Any]]:
        import caldav

        factory = cast(Callable[..., Any], caldav.DAVClient)
        client = factory(
            url=config["url"],
            username=config["username"],
            password=config["password"],
        )
        principal = client.principal()
        calendars = principal.calendars()
        events = []
        for cal in calendars:
            try:
                ical_events = cal.date_search(beginning, end)
                for event in ical_events:
                    events.append({"ical_event": event, "calendar": cal})
            except Exception:
                continue
        return events

    async def _fetch_ics_events(
        self, config: dict[str, Any], beginning: datetime, end: datetime
    ) -> list[dict[str, Any]]:
        response = await self.client.get(config["url"], timeout=30)
        if response.status_code != 200:
            raise HTTPException(502, "Couldn't fetch ICS calendar.")
        cal = ICalCalendar.from_ical(response.content)
        events = []
        for component in cal.walk():
            if component.name == "VEVENT":
                events.append({"ical_component": component})
        return events

    @staticmethod
    def event_record(provider: str, event: dict[str, Any]) -> dict[str, Any] | None:
        if provider == "google":
            if event.get("status") == "cancelled":
                return None

            def google_time(value: dict[str, Any]) -> datetime:
                if value.get("date"):
                    return datetime.fromisoformat(value["date"]).replace(
                        tzinfo=ZoneInfo(value.get("timeZone", "UTC"))
                    )
                return dt(value["dateTime"])

            start, end = google_time(event["start"]), google_time(event["end"])
            title, description, location, all_day = (
                event.get("summary", "Untitled event"),
                event.get("description"),
                event.get("location"),
                "date" in event["start"],
            )
            external_id = event["id"]
        elif provider == "microsoft":
            if event.get("isCancelled"):
                return None
            start, end = dt(event["start"]["dateTime"]), dt(event["end"]["dateTime"])
            title, description, location, all_day = (
                event.get("subject", "Untitled event"),
                event.get("bodyPreview"),
                event.get("location", {}).get("displayName"),
                event.get("isAllDay", False),
            )
            external_id = event["id"]
        elif provider in ("caldav", "ics"):
            ical_obj = event.get("ical_event") or event.get("ical_component")
            if not ical_obj:
                return None
            try:
                uid = str(ical_obj.get("UID", ""))
                dtstart = ical_obj.get("DTSTART")
                dtend = ical_obj.get("DTEND")
                if not dtstart or not dtend:
                    return None
                start = dt(dtstart.dt) if hasattr(dtstart, "dt") else dt(str(dtstart))
                end = dt(dtend.dt) if hasattr(dtend, "dt") else dt(str(dtend))
                title = str(ical_obj.get("SUMMARY", "Untitled event"))
                description = str(ical_obj.get("DESCRIPTION", "")) or None
                location = str(ical_obj.get("LOCATION", "")) or None
                all_day = (
                    isinstance(dtstart.dt, type(datetime.now().date()))
                    if hasattr(dtstart, "dt")
                    else False
                )
                external_id = uid or f"ics-{hashlib.md5(title.encode()).hexdigest()[:8]}"
            except Exception:
                return None
        else:
            return None

        if end <= start:
            return None
        return {
            "title": (title or "Untitled event")[:200],
            "description": (description or "")[:2000] or None,
            "location": (location or "")[:500] or None,
            "start_at": start,
            "end_at": end,
            "is_all_day": all_day,
            "category": "appointment",
            "recurrence_freq": "none",
            "recurrence_rule": {"external_provider": provider, "external_id": external_id},
        }

    async def sync(self, owner: uuid.UUID, identity: uuid.UUID) -> dict[str, Any]:
        row = await self.get_connection(owner, identity)
        if row["provider"] in ("google", "microsoft") and not self.ready(row["provider"]):
            raise HTTPException(503, "The calendar provider is not configured.")
        if row.get("status") == "disconnecting":
            raise HTTPException(409, "This calendar is disconnecting. Try again shortly.")
        if row.get("sync_started_at") and dt(row["sync_started_at"]) > utc_now() - timedelta(
            minutes=15
        ):
            raise HTTPException(409, "This calendar is already syncing. Try again shortly.")
        claimed = await self.store.update(
            "calendar_connections",
            identity,
            {"sync_started_at": utc_now().isoformat(), "status": "syncing"},
            where={"sync_version": row["sync_version"]},
        )
        if not claimed:
            raise HTTPException(409, "This connection changed. Try again.")
        row = claimed
        try:
            provider = row["provider"]
            credentials = self._decrypt_credentials(row)
            beginning = (utc_now() - timedelta(days=30)).replace(
                hour=0, minute=0, second=0, microsecond=0
            )
            end = beginning + timedelta(days=120)

            if provider in ("google", "microsoft"):
                await self.token(row)
                credentials = self._decrypt_credentials(row)
                events = await self.fetch_events(provider, credentials, beginning, end)
            else:
                events = await self.fetch_events(provider, credentials, beginning, end)

            imported_ids: set[str] = set()
            for event in events:
                external_id = event.get("id") if provider in ("google", "microsoft") else None
                cancelled = (
                    event.get("status") == "cancelled"
                    if provider == "google"
                    else bool(event.get("isCancelled"))
                    if provider == "microsoft"
                    else False
                )
                if cancelled and external_id:
                    # A cancelled remote event means the event we previously
                    # imported must be removed. Only events owned by this
                    # profile and bound to this connection are touched:
                    # unrelated local events are never deleted.
                    await self._remove_cancelled_imported_event(owner, identity, external_id)
                    continue
                record = self.event_record(provider, event)
                if record is None:
                    continue
                external_id = record["recurrence_rule"]["external_id"]
                event_id = uuid.uuid5(identity, external_id)
                existing = await self.store.get("calendar_events", event_id, include_deleted=True)
                if existing and (
                    str(existing["created_by_id"]) != str(owner)
                    or (existing.get("recurrence_rule") or {}).get("connection_id") != str(identity)
                ):
                    raise HTTPException(409, "An imported event changed ownership. Sync stopped.")
                record["recurrence_rule"]["connection_id"] = str(identity)
                if existing:
                    saved = await self.store.update(
                        "calendar_events",
                        event_id,
                        {**record, "deleted_at": None},
                        where={"sync_version": existing["sync_version"], "created_by_id": owner},
                    )
                    if not saved:
                        raise HTTPException(409, "A calendar event changed. Try syncing again.")
                else:
                    await self.store.insert(
                        "calendar_events",
                        {
                            "id": event_id,
                            "household_id": row["household_id"],
                            "created_by_id": owner,
                            **record,
                        },
                    )
                imported_ids.add(str(event_id))

            local = await self.store.list("calendar_events", filters={"created_by_id": owner})
            for event in local:
                if (
                    (event.get("recurrence_rule") or {}).get("connection_id") == str(identity)
                    and beginning <= dt(event["start_at"]) < end
                    and str(event["id"]) not in imported_ids
                ):
                    await self.store.delete("calendar_events", event["id"])

            finished = await self.store.update(
                "calendar_connections",
                identity,
                {
                    "sync_started_at": None,
                    "last_synced_at": utc_now().isoformat(),
                    "status": "connected",
                    "last_error": None,
                },
                where={"sync_version": row["sync_version"]},
            )
            if not finished:
                raise HTTPException(409, "This connection changed. Try syncing again.")
            return {"imported": len(imported_ids), "exported": 0}
        except Exception as e:
            await self.store.update(
                "calendar_connections",
                identity,
                {"sync_started_at": None, "status": "sync_failed", "last_error": str(e)},
                where={"sync_version": row["sync_version"]},
            )
            raise

    async def _remove_cancelled_imported_event(
        self, owner: uuid.UUID, identity: uuid.UUID, external_id: str
    ) -> None:
        """Remove a locally imported event that the remote calendar cancelled.

        The event id is deterministic (``uuid5(identity, external_id)``), so a
        cancellation can be matched without trusting the remote payload.
        Only events owned by this profile and bound to this connection are
        removed; manually created local events and other connections are
        never touched.
        """
        event_id = uuid.uuid5(identity, external_id)
        existing = await self.store.get("calendar_events", event_id, include_deleted=True)
        if not existing:
            return
        if str(existing.get("created_by_id", "")) != str(owner):
            return
        if (existing.get("recurrence_rule") or {}).get("connection_id") != str(identity):
            return
        await self.store.delete("calendar_events", event_id)

    async def write_focus_session(
        self,
        owner: uuid.UUID,
        identity: uuid.UUID,
        title: str,
        start_at: datetime,
        end_at: datetime,
        description: str | None = None,
    ) -> dict[str, Any] | None:
        """Write a focus session as a calendar event to the external calendar (two-way sync)."""
        row = await self.get_connection(owner, identity)
        if row.get("read_only"):
            raise HTTPException(409, "This connection is read-only.")
        provider = row["provider"]
        credentials = self._decrypt_credentials(row)

        if provider == "google":
            return await self._write_google_event(credentials, title, start_at, end_at, description)
        elif provider == "microsoft":
            return await self._write_microsoft_event(
                credentials, title, start_at, end_at, description
            )
        else:
            raise HTTPException(400, f"Write not supported for provider: {provider}")

    async def _write_google_event(
        self,
        tokens: dict[str, Any],
        title: str,
        start_at: datetime,
        end_at: datetime,
        description: str | None,
    ) -> dict[str, Any]:
        headers = {
            "Authorization": f"Bearer {tokens['access_token']}",
            "Content-Type": "application/json",
        }
        body = {
            "summary": title,
            "description": description or "",
            "start": {"dateTime": start_at.isoformat(), "timeZone": "UTC"},
            "end": {"dateTime": end_at.isoformat(), "timeZone": "UTC"},
        }
        response = await self.client.post(
            "https://www.googleapis.com/calendar/v3/calendars/primary/events",
            headers=headers,
            json=body,
            timeout=30,
        )
        if response.status_code not in (200, 201):
            raise HTTPException(502, "Couldn't create event in Google Calendar.")
        return dict(response.json())

    async def _write_microsoft_event(
        self,
        tokens: dict[str, Any],
        title: str,
        start_at: datetime,
        end_at: datetime,
        description: str | None,
    ) -> dict[str, Any]:
        headers = {
            "Authorization": f"Bearer {tokens['access_token']}",
            "Content-Type": "application/json",
        }
        body = {
            "subject": title,
            "body": {"contentType": "text", "content": description or ""},
            "start": {"dateTime": start_at.isoformat(), "timeZone": "UTC"},
            "end": {"dateTime": end_at.isoformat(), "timeZone": "UTC"},
        }
        response = await self.client.post(
            "https://graph.microsoft.com/v1.0/me/events",
            headers=headers,
            json=body,
            timeout=30,
        )
        if response.status_code not in (200, 201):
            raise HTTPException(502, "Couldn't create event in Microsoft Calendar.")
        return dict(response.json())

    async def disconnect(self, owner: uuid.UUID, identity: uuid.UUID) -> None:
        row = await self.get_connection(owner, identity)
        if row.get("sync_started_at") and dt(row["sync_started_at"]) > utc_now() - timedelta(
            minutes=15
        ):
            raise HTTPException(409, "Wait for the current sync to finish before disconnecting.")
        claimed = await self.store.update(
            "calendar_connections",
            identity,
            {"status": "disconnecting"},
            where={"sync_version": row["sync_version"]},
        )
        if not claimed:
            raise HTTPException(409, "This connection changed. Try again.")
        row = claimed
        if row["provider"] == "google" and self.ready("google"):
            tokens = json.loads(self.cipher().decrypt(row["credentials"].encode()))
            response = await self.client.post(
                "https://oauth2.googleapis.com/revoke",
                data={"token": tokens.get("refresh_token", tokens["access_token"])},
                timeout=30,
            )
            if response.status_code not in {200, 400}:
                raise HTTPException(502, "Couldn't revoke provider access. Try again.")
        for event in await self.store.list("calendar_events", filters={"created_by_id": owner}):
            if (event.get("recurrence_rule") or {}).get("connection_id") == str(identity):
                await self.store.delete("calendar_events", event["id"])
        await self.store.delete("calendar_connections", identity)

