# Database Schema

**Project:** Orovi  
**Version:** 1.0.0  
**Date:** 2026-07-26

---

## 1. Overview

Orovi uses a dual-database strategy:

| Store | Engine | Purpose |
|-------|--------|---------|
| **Local** | SQLite 3 (WAL) | Hub offline-first source of truth |
| **Cloud** | Supabase PostgreSQL 15 | Cross-device sync, auth, backup |

Schemas are structurally identical. SQLite omits PostgreSQL-specific features (enums become TEXT + CHECK, UUIDs stored as TEXT). Supabase adds Row Level Security policies.

All tables include sync metadata columns:

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `created_at` | TIMESTAMPTZ | Creation timestamp (UTC) |
| `updated_at` | TIMESTAMPTZ | Last modification (UTC) |
| `deleted_at` | TIMESTAMPTZ NULL | Soft delete |
| `sync_version` | BIGINT | Monotonic version for conflict detection |
| `sync_status` | TEXT | `synced`, `pending`, `conflict` |

---

## 2. Enumerations

PostgreSQL uses native ENUMs; SQLite uses TEXT with CHECK constraints.

```sql
-- PostgreSQL
CREATE TYPE user_role AS ENUM ('student', 'parent', 'admin');
CREATE TYPE task_type AS ENUM ('homework', 'reading', 'business', 'project', 'exercise', 'chore', 'appointment');
CREATE TYPE task_priority AS ENUM ('low', 'medium', 'high', 'urgent');
CREATE TYPE task_status AS ENUM ('pending', 'in_progress', 'completed', 'cancelled');
CREATE TYPE event_category AS ENUM ('school', 'sports', 'homework', 'appointment', 'birthday', 'family', 'business', 'project');
CREATE TYPE recurrence_freq AS ENUM ('none', 'daily', 'weekly', 'monthly');
CREATE TYPE focus_session_status AS ENUM ('active', 'paused', 'completed', 'cancelled');
CREATE TYPE notification_type AS ENUM ('homework', 'reading', 'sports', 'parent_task', 'appointment', 'distraction', 'long_session', 'deadline', 'milestone', 'focus', 'system');
CREATE TYPE unlock_request_status AS ENUM ('pending', 'approved', 'denied', 'expired');
CREATE TYPE override_status AS ENUM ('active', 'expired', 'revoked');
CREATE TYPE device_platform AS ENUM ('linux_hub', 'tablet', 'iphone', 'parent_mobile', 'parent_web');
CREATE TYPE sync_status AS ENUM ('synced', 'pending', 'conflict');
CREATE TYPE schedule_block_type AS ENUM ('task', 'reading', 'exercise', 'break', 'free', 'focus', 'event');
CREATE TYPE memory_category AS ENUM ('goal', 'habit', 'book', 'school', 'sport', 'business', 'project', 'deadline', 'preference', 'family');
```

---

## 3. Core Tables

### 3.1 profiles

Extends Supabase `auth.users`.

```sql
CREATE TABLE profiles (
    id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email           TEXT NOT NULL,
    display_name    TEXT NOT NULL,
    role            user_role NOT NULL DEFAULT 'student',
    avatar_url      TEXT,
    timezone        TEXT NOT NULL DEFAULT 'America/New_York',
    locale          TEXT NOT NULL DEFAULT 'en-US',
    household_id    UUID NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ,
    sync_version    BIGINT NOT NULL DEFAULT 1,
    sync_status     sync_status NOT NULL DEFAULT 'synced'
);

CREATE INDEX idx_profiles_household ON profiles(household_id);
CREATE INDEX idx_profiles_role ON profiles(role);
```

### 3.2 households

```sql
CREATE TABLE households (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            TEXT NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ,
    sync_version    BIGINT NOT NULL DEFAULT 1,
    sync_status     sync_status NOT NULL DEFAULT 'synced'
);
```

### 3.3 household_members

Links users to households with roles.

```sql
CREATE TABLE household_members (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    household_id    UUID NOT NULL REFERENCES households(id),
    profile_id      UUID NOT NULL REFERENCES profiles(id),
    role            user_role NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ,
    sync_version    BIGINT NOT NULL DEFAULT 1,
    sync_status     sync_status NOT NULL DEFAULT 'synced',
    UNIQUE(household_id, profile_id)
);
```

### 3.4 devices

```sql
CREATE TABLE devices (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id      UUID NOT NULL REFERENCES profiles(id),
    name            TEXT NOT NULL,
    platform        device_platform NOT NULL,
    device_token    TEXT,                    -- FCM/APNs token
    last_seen_at    TIMESTAMPTZ,
    is_active       BOOLEAN NOT NULL DEFAULT true,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ,
    sync_version    BIGINT NOT NULL DEFAULT 1,
    sync_status     sync_status NOT NULL DEFAULT 'synced'
);

CREATE INDEX idx_devices_profile ON devices(profile_id);
```

---

## 4. Task Management

### 4.1 tasks

```sql
CREATE TABLE tasks (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    household_id        UUID NOT NULL REFERENCES households(id),
    owner_id            UUID NOT NULL REFERENCES profiles(id),
    created_by_id       UUID NOT NULL REFERENCES profiles(id),
    assigned_to_id      UUID NOT NULL REFERENCES profiles(id),
    title               TEXT NOT NULL,
    description         TEXT,
    task_type           task_type NOT NULL,
    priority            task_priority NOT NULL DEFAULT 'medium',
    status              task_status NOT NULL DEFAULT 'pending',
    deadline            TIMESTAMPTZ,
    estimated_minutes   INTEGER,
    progress_percent    INTEGER NOT NULL DEFAULT 0 CHECK (progress_percent BETWEEN 0 AND 100),
    recurrence_freq     recurrence_freq NOT NULL DEFAULT 'none',
    recurrence_rule     JSONB,               -- RFC 5545 RRULE or simplified JSON
    parent_notes        TEXT,                -- Notes from parent (visible to student)
    is_private_note     BOOLEAN NOT NULL DEFAULT false,
    completed_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ,
    sync_version        BIGINT NOT NULL DEFAULT 1,
    sync_status         sync_status NOT NULL DEFAULT 'pending'
);

CREATE INDEX idx_tasks_assigned ON tasks(assigned_to_id, status);
CREATE INDEX idx_tasks_deadline ON tasks(deadline) WHERE deleted_at IS NULL;
CREATE INDEX idx_tasks_household ON tasks(household_id);
CREATE INDEX idx_tasks_sync ON tasks(sync_status) WHERE sync_status = 'pending';
```

### 4.2 subtasks

```sql
CREATE TABLE subtasks (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id         UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    title           TEXT NOT NULL,
    is_completed    BOOLEAN NOT NULL DEFAULT false,
    sort_order      INTEGER NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ,
    sync_version    BIGINT NOT NULL DEFAULT 1,
    sync_status     sync_status NOT NULL DEFAULT 'pending'
);

CREATE INDEX idx_subtasks_task ON subtasks(task_id);
```

### 4.3 task_dependencies

```sql
CREATE TABLE task_dependencies (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id             UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    depends_on_task_id  UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(task_id, depends_on_task_id),
    CHECK (task_id != depends_on_task_id)
);
```

### 4.4 task_attachments

```sql
CREATE TABLE task_attachments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id         UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    file_name       TEXT NOT NULL,
    storage_path    TEXT NOT NULL,           -- Supabase Storage path
    mime_type       TEXT NOT NULL,
    size_bytes      BIGINT NOT NULL,
    uploaded_by_id  UUID NOT NULL REFERENCES profiles(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ,
    sync_version    BIGINT NOT NULL DEFAULT 1,
    sync_status     sync_status NOT NULL DEFAULT 'pending'
);
```

---

## 5. Calendar

### 5.1 calendar_events

```sql
CREATE TABLE calendar_events (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    household_id        UUID NOT NULL REFERENCES households(id),
    created_by_id       UUID NOT NULL REFERENCES profiles(id),
    title               TEXT NOT NULL,
    description         TEXT,
    category            event_category NOT NULL,
    location            TEXT,
    start_at            TIMESTAMPTZ NOT NULL,
    end_at              TIMESTAMPTZ NOT NULL,
    is_all_day          BOOLEAN NOT NULL DEFAULT false,
    recurrence_freq     recurrence_freq NOT NULL DEFAULT 'none',
    recurrence_rule     JSONB,
    recurrence_parent_id UUID REFERENCES calendar_events(id),
    reminder_minutes    INTEGER[],             -- e.g. {60, 15}
    color               TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ,
    sync_version        BIGINT NOT NULL DEFAULT 1,
    sync_status         sync_status NOT NULL DEFAULT 'pending'
);

CREATE INDEX idx_events_household ON calendar_events(household_id);
CREATE INDEX idx_events_start ON calendar_events(start_at, end_at);
```

---

## 6. Daily Planner

### 6.1 daily_plans

```sql
CREATE TABLE daily_plans (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id      UUID NOT NULL REFERENCES profiles(id),
    plan_date       DATE NOT NULL,
    generated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    ai_model        TEXT NOT NULL,             -- Model used for generation
    summary         TEXT,
    is_manual_override BOOLEAN NOT NULL DEFAULT false,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ,
    sync_version    BIGINT NOT NULL DEFAULT 1,
    sync_status     sync_status NOT NULL DEFAULT 'pending',
    UNIQUE(profile_id, plan_date)
);
```

### 6.2 schedule_blocks

```sql
CREATE TABLE schedule_blocks (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    daily_plan_id   UUID NOT NULL REFERENCES daily_plans(id) ON DELETE CASCADE,
    block_type      schedule_block_type NOT NULL,
    title           TEXT NOT NULL,
    start_at        TIMESTAMPTZ NOT NULL,
    end_at          TIMESTAMPTZ NOT NULL,
    task_id         UUID REFERENCES tasks(id),
    event_id        UUID REFERENCES calendar_events(id),
    sort_order      INTEGER NOT NULL DEFAULT 0,
    is_flexible     BOOLEAN NOT NULL DEFAULT true,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ,
    sync_version    BIGINT NOT NULL DEFAULT 1,
    sync_status     sync_status NOT NULL DEFAULT 'pending'
);

CREATE INDEX idx_blocks_plan ON schedule_blocks(daily_plan_id);
CREATE INDEX idx_blocks_time ON schedule_blocks(start_at, end_at);
```

---

## 7. Reading

### 7.1 books

```sql
CREATE TABLE books (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id      UUID NOT NULL REFERENCES profiles(id),
    title           TEXT NOT NULL,
    author          TEXT,
    total_pages     INTEGER NOT NULL,
    current_page    INTEGER NOT NULL DEFAULT 0,
    is_active       BOOLEAN NOT NULL DEFAULT false,
    started_at      TIMESTAMPTZ,
    completed_at    TIMESTAMPTZ,
    cover_url       TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ,
    sync_version    BIGINT NOT NULL DEFAULT 1,
    sync_status     sync_status NOT NULL DEFAULT 'pending'
);

CREATE INDEX idx_books_profile ON books(profile_id);
CREATE UNIQUE INDEX idx_books_active ON books(profile_id) WHERE is_active = true AND deleted_at IS NULL;
```

### 7.2 reading_sessions

```sql
CREATE TABLE reading_sessions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    book_id         UUID NOT NULL REFERENCES books(id),
    profile_id      UUID NOT NULL REFERENCES profiles(id),
    start_page      INTEGER NOT NULL,
    end_page        INTEGER NOT NULL,
    pages_read      INTEGER GENERATED ALWAYS AS (end_page - start_page) STORED,
    duration_minutes INTEGER,
    session_date    DATE NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    sync_version    BIGINT NOT NULL DEFAULT 1,
    sync_status     sync_status NOT NULL DEFAULT 'pending'
);

CREATE INDEX idx_reading_sessions_book ON reading_sessions(book_id);
CREATE INDEX idx_reading_sessions_date ON reading_sessions(profile_id, session_date);
```

### 7.3 book_notes

```sql
CREATE TABLE book_notes (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    book_id         UUID NOT NULL REFERENCES books(id),
    profile_id      UUID NOT NULL REFERENCES profiles(id),
    page_number     INTEGER,
    content         TEXT NOT NULL,
    is_private      BOOLEAN NOT NULL DEFAULT true,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ,
    sync_version    BIGINT NOT NULL DEFAULT 1,
    sync_status     sync_status NOT NULL DEFAULT 'pending'
);
```

### 7.4 reading_streaks

```sql
CREATE TABLE reading_streaks (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id      UUID NOT NULL REFERENCES profiles(id) UNIQUE,
    current_streak  INTEGER NOT NULL DEFAULT 0,
    longest_streak  INTEGER NOT NULL DEFAULT 0,
    last_read_date  DATE,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    sync_version    BIGINT NOT NULL DEFAULT 1,
    sync_status     sync_status NOT NULL DEFAULT 'pending'
);
```

---

## 8. Focus & Screen Time

### 8.1 focus_sessions

```sql
CREATE TABLE focus_sessions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id          UUID NOT NULL REFERENCES profiles(id),
    status              focus_session_status NOT NULL DEFAULT 'active',
    started_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    ended_at            TIMESTAMPTZ,
    planned_minutes     INTEGER,
    task_id             UUID REFERENCES tasks(id),
    ai_triggered        BOOLEAN NOT NULL DEFAULT false,
    interruption_count  INTEGER NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    sync_version        BIGINT NOT NULL DEFAULT 1,
    sync_status         sync_status NOT NULL DEFAULT 'pending'
);

CREATE INDEX idx_focus_active ON focus_sessions(profile_id, status) WHERE status = 'active';
```

### 8.2 focus_interruptions

```sql
CREATE TABLE focus_interruptions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    focus_session_id    UUID NOT NULL REFERENCES focus_sessions(id),
    source              TEXT NOT NULL,         -- app name or domain
    source_type         TEXT NOT NULL,         -- 'application' | 'website'
    occurred_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    duration_seconds    INTEGER,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    sync_version        BIGINT NOT NULL DEFAULT 1,
    sync_status         sync_status NOT NULL DEFAULT 'pending'
);
```

### 8.3 screen_time_policies

```sql
CREATE TABLE screen_time_policies (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id          UUID NOT NULL REFERENCES profiles(id),
    app_identifier      TEXT NOT NULL,         -- iOS bundle ID or Android package
    app_display_name    TEXT NOT NULL,
    daily_limit_minutes INTEGER NOT NULL,
    earned_minutes      INTEGER NOT NULL DEFAULT 0,
    used_minutes        INTEGER NOT NULL DEFAULT 0,
    reset_at            TIMESTAMPTZ NOT NULL,  -- Next daily reset
    is_enabled          BOOLEAN NOT NULL DEFAULT true,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    sync_version        BIGINT NOT NULL DEFAULT 1,
    sync_status         sync_status NOT NULL DEFAULT 'pending',
    UNIQUE(profile_id, app_identifier)
);
```

### 8.4 screen_time_unlock_rules

```sql
CREATE TABLE screen_time_unlock_rules (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    policy_id               UUID NOT NULL REFERENCES screen_time_policies(id),
    task_type               task_type NOT NULL,
    unlock_minutes          INTEGER NOT NULL,
    min_progress_percent    INTEGER NOT NULL DEFAULT 100,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    sync_version            BIGINT NOT NULL DEFAULT 1,
    sync_status             sync_status NOT NULL DEFAULT 'pending'
);
```

### 8.5 unlock_requests

```sql
CREATE TABLE unlock_requests (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id      UUID NOT NULL REFERENCES profiles(id),
    policy_id       UUID NOT NULL REFERENCES screen_time_policies(id),
    task_id         UUID REFERENCES tasks(id),
    requested_minutes INTEGER NOT NULL,
    status          unlock_request_status NOT NULL DEFAULT 'pending',
    resolved_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    sync_version    BIGINT NOT NULL DEFAULT 1,
    sync_status     sync_status NOT NULL DEFAULT 'pending'
);
```

### 8.6 emergency_overrides

```sql
CREATE TABLE emergency_overrides (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id      UUID NOT NULL REFERENCES profiles(id),
    policy_id       UUID REFERENCES screen_time_policies(id),
    reason          TEXT NOT NULL,
    granted_minutes INTEGER NOT NULL,
    status          override_status NOT NULL DEFAULT 'active',
    confirmed_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at      TIMESTAMPTZ NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    sync_version    BIGINT NOT NULL DEFAULT 1,
    sync_status     sync_status NOT NULL DEFAULT 'pending'
);

CREATE INDEX idx_overrides_profile ON emergency_overrides(profile_id, created_at);
```

---

## 9. Productivity

### 9.1 activity_snapshots

```sql
CREATE TABLE activity_snapshots (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id      UUID NOT NULL REFERENCES profiles(id),
    captured_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    app_name        TEXT NOT NULL,
    window_title    TEXT,
    is_idle         BOOLEAN NOT NULL DEFAULT false,
    idle_seconds    INTEGER NOT NULL DEFAULT 0,
    session_type    TEXT,                    -- 'coding', 'study', 'reading', 'other'
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    sync_version    BIGINT NOT NULL DEFAULT 1,
    sync_status     sync_status NOT NULL DEFAULT 'pending'
);

CREATE INDEX idx_activity_time ON activity_snapshots(profile_id, captured_at);
```

### 9.2 productivity_reports

```sql
CREATE TABLE productivity_reports (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id          UUID NOT NULL REFERENCES profiles(id),
    report_type         TEXT NOT NULL,         -- 'daily', 'weekly', 'monthly'
    period_start        DATE NOT NULL,
    period_end          DATE NOT NULL,
    focus_score         NUMERIC(5,2),
    total_focus_minutes INTEGER NOT NULL DEFAULT 0,
    total_idle_minutes  INTEGER NOT NULL DEFAULT 0,
    coding_minutes      INTEGER NOT NULL DEFAULT 0,
    study_minutes       INTEGER NOT NULL DEFAULT 0,
    reading_minutes     INTEGER NOT NULL DEFAULT 0,
    top_apps            JSONB,
    recommendations     JSONB,
    generated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    sync_version        BIGINT NOT NULL DEFAULT 1,
    sync_status         sync_status NOT NULL DEFAULT 'pending',
    UNIQUE(profile_id, report_type, period_start)
);
```

---

## 10. AI

### 10.1 ai_conversations

```sql
CREATE TABLE ai_conversations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id      UUID NOT NULL REFERENCES profiles(id),
    title           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ,
    sync_version    BIGINT NOT NULL DEFAULT 1,
    sync_status     sync_status NOT NULL DEFAULT 'pending'
);
```

### 10.2 ai_messages

```sql
CREATE TABLE ai_messages (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id     UUID NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
    role                TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    content             TEXT NOT NULL,
    model               TEXT,
    token_count         INTEGER,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    sync_version        BIGINT NOT NULL DEFAULT 1,
    sync_status         sync_status NOT NULL DEFAULT 'pending'
);

CREATE INDEX idx_messages_conversation ON ai_messages(conversation_id, created_at);
```

### 10.3 ai_memory

```sql
CREATE TABLE ai_memory (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id      UUID NOT NULL REFERENCES profiles(id),
    category        memory_category NOT NULL,
    key             TEXT NOT NULL,
    value           JSONB NOT NULL,
    importance      INTEGER NOT NULL DEFAULT 5 CHECK (importance BETWEEN 1 AND 10),
    last_accessed_at TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ,
    sync_version    BIGINT NOT NULL DEFAULT 1,
    sync_status     sync_status NOT NULL DEFAULT 'pending',
    UNIQUE(profile_id, category, key)
);

CREATE INDEX idx_memory_profile ON ai_memory(profile_id, category);
```

### 10.4 ai_settings

```sql
CREATE TABLE ai_settings (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id          UUID NOT NULL REFERENCES profiles(id) UNIQUE,
    active_model        TEXT NOT NULL,
    fallback_models     TEXT[] NOT NULL DEFAULT '{}',
    temperature         NUMERIC(3,2) NOT NULL DEFAULT 0.70,
    max_tokens          INTEGER NOT NULL DEFAULT 4096,
    proactive_enabled   BOOLEAN NOT NULL DEFAULT true,
    morning_plan_time   TIME NOT NULL DEFAULT '06:00',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    sync_version        BIGINT NOT NULL DEFAULT 1,
    sync_status         sync_status NOT NULL DEFAULT 'pending'
);
```

---

## 11. Goals & Notifications

### 11.1 goals

```sql
CREATE TABLE goals (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id      UUID NOT NULL REFERENCES profiles(id),
    title           TEXT NOT NULL,
    description     TEXT,
    target_date     DATE,
    progress_percent INTEGER NOT NULL DEFAULT 0 CHECK (progress_percent BETWEEN 0 AND 100),
    is_completed    BOOLEAN NOT NULL DEFAULT false,
    completed_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ,
    sync_version    BIGINT NOT NULL DEFAULT 1,
    sync_status     sync_status NOT NULL DEFAULT 'pending'
);
```

### 11.2 notifications

```sql
CREATE TABLE notifications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id      UUID NOT NULL REFERENCES profiles(id),
    type            notification_type NOT NULL,
    title           TEXT NOT NULL,
    body            TEXT NOT NULL,
    data            JSONB,
    is_read         BOOLEAN NOT NULL DEFAULT false,
    read_at         TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    sync_version    BIGINT NOT NULL DEFAULT 1,
    sync_status     sync_status NOT NULL DEFAULT 'pending'
);

CREATE INDEX idx_notifications_profile ON notifications(profile_id, is_read, created_at DESC);
```

### 11.3 notification_preferences

```sql
CREATE TABLE notification_preferences (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id      UUID NOT NULL REFERENCES profiles(id),
    notification_type notification_type NOT NULL,
    is_enabled      BOOLEAN NOT NULL DEFAULT true,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(profile_id, notification_type)
);
```

---

## 12. Settings & Sync

### 12.1 user_settings

```sql
CREATE TABLE user_settings (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id      UUID NOT NULL REFERENCES profiles(id) UNIQUE,
    settings        JSONB NOT NULL DEFAULT '{}',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    sync_version    BIGINT NOT NULL DEFAULT 1,
    sync_status     sync_status NOT NULL DEFAULT 'pending'
);
```

### 12.2 sync_outbox

Local-only table (SQLite hub; not replicated to Supabase).

```sql
CREATE TABLE sync_outbox (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    table_name      TEXT NOT NULL,
    record_id       UUID NOT NULL,
    operation       TEXT NOT NULL CHECK (operation IN ('insert', 'update', 'delete')),
    payload         JSONB NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    retry_count     INTEGER NOT NULL DEFAULT 0,
    last_error      TEXT,
    processed_at    TIMESTAMPTZ
);

CREATE INDEX idx_outbox_pending ON sync_outbox(processed_at) WHERE processed_at IS NULL;
```

### 12.3 sync_cursors

```sql
CREATE TABLE sync_cursors (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    table_name      TEXT NOT NULL UNIQUE,
    last_synced_at  TIMESTAMPTZ NOT NULL,
    last_sync_version BIGINT NOT NULL DEFAULT 0,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### 12.4 focus_blocklists

```sql
CREATE TABLE focus_blocklists (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id      UUID NOT NULL REFERENCES profiles(id),
    entry_type      TEXT NOT NULL CHECK (entry_type IN ('application', 'website', 'category')),
    pattern         TEXT NOT NULL,
    is_active       BOOLEAN NOT NULL DEFAULT true,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    sync_version    BIGINT NOT NULL DEFAULT 1,
    sync_status     sync_status NOT NULL DEFAULT 'pending'
);
```

---

## 13. Seed Data

Initial seed for development:

```sql
-- Atomic Habits as active book
INSERT INTO books (id, profile_id, title, author, total_pages, current_page, is_active, started_at)
VALUES (
    gen_random_uuid(),
    '<student_profile_id>',
    'Atomic Habits',
    'James Clear',
    320,
    0,
    true,
    now()
);

-- Default screen time policy for Instagram
INSERT INTO screen_time_policies (profile_id, app_identifier, app_display_name, daily_limit_minutes, reset_at)
VALUES (
    '<student_profile_id>',
    'com.burbn.instagram',
    'Instagram',
    60,
    (CURRENT_DATE + INTERVAL '1 day')::timestamptz
);

-- Unlock rule: homework completion → 15 min
INSERT INTO screen_time_unlock_rules (policy_id, task_type, unlock_minutes, min_progress_percent)
VALUES (
    '<instagram_policy_id>',
    'homework',
    15,
    100
);
```

---

## 14. Migration Strategy

1. **Alembic** manages PostgreSQL migrations (Supabase)
2. **Mirrored Alembic revisions** applied to SQLite with dialect adaptations
3. Migration naming: `YYYYMMDD_HHMM_description.py`
4. Every migration includes both `upgrade()` and `downgrade()`
5. RLS policies applied in separate Supabase migration files under `supabase/migrations/`

---

## 15. Indexing Strategy

- All foreign keys indexed
- Composite indexes on common query patterns (assigned tasks, event date ranges, activity time series)
- Partial indexes on `sync_status = 'pending'` for outbox processing
- Partial index on active focus sessions and active books
