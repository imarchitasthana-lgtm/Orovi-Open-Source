# Synchronization Architecture

**Project:** Orovi  
**Version:** 1.0.0  
**Date:** 2026-07-26

---

## 1. Design Goals

| Goal | Approach |
|------|----------|
| Offline-first | All writes go to SQLite first |
| No data loss | Outbox pattern with persistent queue |
| Eventual consistency | Background sync + realtime push |
| Idempotent sync | Upsert by UUID; version vectors detect conflicts |
| Role-aware | Family writes to Supabase; hub pulls and reorganizes |

---

## 2. Architecture Overview

```mermaid
flowchart TB
    subgraph hub [Linux Hub]
        App[Application Services]
        SQLite[(SQLite)]
        Outbox[sync_outbox]
        Worker[Sync Worker]
        Cursors[sync_cursors]
    end

    subgraph cloud [Supabase]
        PG[(PostgreSQL)]
        RT[Realtime]
    end

    subgraph clients [Clients]
        Tablet[Tablet]
        iPhone[iPhone]
        Family[Family Apps]
    end

    App -->|write| SQLite
    App -->|enqueue| Outbox
    Worker -->|read pending| Outbox
    Worker -->|push upsert| PG
    Worker -->|update| Cursors
    RT -->|postgres_changes| Worker
    Worker -->|pull upsert| SQLite
    Worker -->|broadcast| WS[WebSocket Server]

    Family -->|direct write| PG
    PG --> RT
    RT -.->|optional| Tablet
    RT -.->|optional| iPhone

    Tablet -->|read/write| App
    iPhone -->|read/write| App
    WS --> Tablet
    WS --> iPhone
```

---

## 3. Write Path

### 3.1 Hub-Originated Write

```mermaid
sequenceDiagram
    participant Service
    participant SQLite
    participant Outbox
    participant Worker
    participant Supabase
    participant WS

    Service->>SQLite: BEGIN TRANSACTION
    Service->>SQLite: INSERT/UPDATE row (sync_status=pending)
    Service->>Outbox: INSERT (table, record_id, operation, payload)
    Service->>SQLite: COMMIT
    Service-->>WS: Emit local event (immediate UI update)

    Note over Worker: Async (every 10s or on trigger)
    Worker->>Outbox: SELECT pending rows
    Worker->>Supabase: UPSERT row
    Supabase-->>Worker: OK
    Worker->>SQLite: UPDATE sync_status=synced
    Worker->>Outbox: UPDATE processed_at
    Worker->>WS: Emit sync.completed
```

### 3.2 Family-Originated Write

```mermaid
sequenceDiagram
    participant Family
    participant Supabase
    participant Realtime
    participant Worker
    participant SQLite
    participant AI
    participant WS

    Family->>Supabase: INSERT task (RLS validated)
    Supabase->>Realtime: postgres_changes event
    Realtime->>Worker: New row notification
    Worker->>Supabase: FETCH full row
    Worker->>SQLite: UPSERT row (sync_status=synced)
    Worker->>AI: Trigger schedule reorganization
    AI->>SQLite: Update daily_plan + blocks
    Worker->>WS: schedule.updated
```

### 3.3 Client Read Path

Clients (tablet, iPhone) always read from the hub API, which reads SQLite. This ensures consistent view regardless of cloud sync state.

---

## 4. Sync Worker

### 4.1 Cycle Phases

Each sync cycle (default: every 10 seconds when online):

1. **Push** — Process `sync_outbox` pending entries
2. **Pull** — Fetch changes from Supabase since `sync_cursors.last_synced_at`
3. **Reconcile** — Resolve any conflicts
4. **Notify** — Broadcast changes via WebSocket

### 4.2 Push Logic

```python
# Pseudocode
for entry in outbox.get_pending(limit=100):
    try:
        if entry.operation == "delete":
            supabase.table(entry.table_name).delete().eq("id", entry.record_id)
        else:
            supabase.table(entry.table_name).upsert(entry.payload)
        local.mark_synced(entry.table_name, entry.record_id)
        outbox.mark_processed(entry.id)
    except NetworkError:
        outbox.increment_retry(entry.id)
        if entry.retry_count > MAX_RETRIES:
            alert_admin(entry)
    except ConflictError as e:
        local.mark_conflict(entry.table_name, entry.record_id)
        conflict_queue.add(e)
```

### 4.3 Pull Logic

```python
for table in SYNCED_TABLES:
    cursor = cursors.get(table)
    changes = supabase.table(table).select("*").gt("updated_at", cursor.last_synced_at)
    for row in changes:
        local.upsert_if_newer(row)
    cursors.update(table, max_updated_at(changes))
```

---

## 5. Conflict Resolution

### 5.1 Detection

Conflict occurs when:
- Local `sync_version` ≠ remote `sync_version` AND
- Both have been modified since last sync AND
- `updated_at` timestamps differ

### 5.2 Resolution Strategies

| Entity Type | Strategy | Rationale |
|-------------|----------|-----------|
| Scalar fields (title, deadline, priority) | Last-write-wins (highest `sync_version`) | Simple, predictable |
| Progress percent | Max value wins | Never regress progress |
| Schedule blocks | Hub wins | AI scheduling is authoritative |
| AI settings | Hub wins | Student controls AI locally |
| AI conversations/messages | Hub wins | Private, hub-only creation |
| Subtasks | Merge by ID | Independent items |
| Reading sessions | Append-only merge | Never delete sessions |
| Emergency overrides | Append-only | Audit trail |
| Screen time used_minutes | Max value wins | Prevent allowance reset exploit |

### 5.3 Conflict Flow

```mermaid
flowchart TD
    Detect[Conflict Detected] --> Type{Entity Type?}
    Type -->|Scalar| LWW[Last Write Wins]
    Type -->|Collection| Merge[Merge by ID]
    Type -->|Hub-authoritative| HubWins[Hub Version Wins]
    Type -->|Append-only| Append[Keep Both]
    LWW --> Mark[Mark synced]
    Merge --> Mark
    HubWins --> Mark
    Append --> Mark
    Mark --> Log[Log conflict resolution]
```

Conflicts are logged to `sync_conflict_log` (local-only) for debugging.

---

## 6. Offline Behavior

### 6.1 Hub Offline (No Internet)

| Operation | Behavior |
|-----------|----------|
| Create task | Saved to SQLite + outbox |
| AI chat | Works (Ollama local) |
| Daily plan | Generated locally |
| Activity monitor | Continues recording |
| Family adds task | Queued in Supabase; pulled when online |
| Client apps | Continue working via hub API |

### 6.2 Client Offline (No Hub Connection)

| Client | Behavior |
|--------|----------|
| Tablet | Show cached dashboard (Drift); banner "Hub unreachable" |
| iPhone | Show cached data (SwiftData); retry connection |
| Family apps | Direct Supabase writes still work if internet available |

### 6.3 Reconnection

```mermaid
sequenceDiagram
    participant Hub
    participant Supabase
    participant Clients

    Hub->>Supabase: Connection restored
    Hub->>Hub: Run full sync cycle
    Hub->>Supabase: Push outbox (may be large backlog)
    Hub->>Supabase: Pull all changes since last cursor
    Hub->>Hub: Reconcile conflicts
    Hub->>Hub: Regenerate schedule if needed
    Hub->>Clients: WebSocket sync.completed + updated data
```

---

## 7. Realtime Channels

### 7.1 Supabase Realtime (Hub Listener)

Hub subscribes to Postgres changes on synced tables:

```javascript
supabase.channel('hub-sync')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, handler)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'calendar_events' }, handler)
  .subscribe()
```

### 7.2 Hub WebSocket (Client Broadcast)

After any sync cycle or local write, hub broadcasts to subscribed clients:

| Channel | Events |
|---------|--------|
| `dashboard` | schedule.updated, task.updated, reading.updated |
| `notifications` | notification.new |
| `focus` | focus.started, focus.interruption, focus.ended |
| `screen_time` | screen_time.updated |

Clients subscribe on connect:

```json
{ "type": "subscribe", "channels": ["dashboard", "notifications", "focus"] }
```

---

## 8. Sync Metadata

Every synced row carries:

```sql
sync_version  BIGINT    -- Incremented on every write
sync_status   TEXT      -- synced | pending | conflict
updated_at    TIMESTAMPTZ  -- Last modification
deleted_at    TIMESTAMPTZ  -- Soft delete (synced as delete operation)
```

**Version increment:** On every write, `sync_version = sync_version + 1` and `sync_status = 'pending'`.

---

## 9. Initial Sync (First Run)

```mermaid
sequenceDiagram
    participant Hub
    participant Supabase

    Hub->>Supabase: Authenticate with service role
    loop Each synced table
        Hub->>Supabase: SELECT * (paginated)
        Hub->>Hub: INSERT into SQLite
    end
    Hub->>Hub: Initialize sync_cursors
    Hub->>Hub: Mark all rows synced
    Hub->>Hub: Start sync worker + realtime listener
```

Estimated initial sync: < 30 seconds for typical household data.

---

## 10. Sync Monitoring

### GET /sync/status Response Fields

| Field | Description |
|-------|-------------|
| `is_online` | Hub can reach Supabase |
| `last_sync_at` | Last successful cycle completion |
| `pending_outbox_count` | Unpushed local changes |
| `conflict_count` | Unresolved conflicts |
| `tables[].pending_count` | Per-table pending rows |

### Alerts

| Condition | Action |
|-----------|--------|
| Outbox > 100 pending for > 1 hour | Log warning |
| Sync failed > 5 consecutive cycles | Desktop notification |
| Conflict count > 0 | Log info; auto-resolve |
| Last sync > 30 minutes (while online) | Retry with exponential backoff |

---

## 11. Data Flow Summary

| Source | Write Target | Sync Direction | Trigger |
|--------|-------------|----------------|---------|
| Hub services | SQLite → Outbox → Supabase | Push | Every 10s |
| Family apps | Supabase direct | Pull to hub | Realtime event |
| Supabase changes | SQLite | Pull | Realtime + poll fallback |
| Client apps | Hub API → SQLite | Indirect | API call |
| Activity monitor | SQLite | Push | Snapshot batch every 60s |

---

## 12. Testing Strategy

| Test | Description |
|------|-------------|
| Offline create | Create task offline; verify outbox; verify push on reconnect |
| Parent → student | Family adds chore; verify appears on dashboard within 10s |
| Conflict | Simultaneous edit of same task; verify LWW resolution |
| Backlog | Queue 500 changes offline; verify all sync within 60s |
| Idempotency | Push same outbox entry twice; verify no duplicates |
| Soft delete | Delete task; verify propagated as delete to all stores |
