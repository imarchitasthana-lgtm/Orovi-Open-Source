# Entity-Relationship Diagrams

**Project:** Orovi  
**Version:** 1.0.0  
**Date:** 2026-07-26

---

## 1. Core Domain ER Diagram

```mermaid
erDiagram
    households ||--o{ household_members : contains
    profiles ||--o{ household_members : belongs_to
    profiles ||--o{ devices : owns
    profiles ||--|| ai_settings : configures
    profiles ||--|| user_settings : has
    profiles ||--|| reading_streaks : tracks

    households ||--o{ tasks : contains
    profiles ||--o{ tasks : assigned_to
    profiles ||--o{ tasks : created_by
    tasks ||--o{ subtasks : has
    tasks ||--o{ task_attachments : has
    tasks ||--o{ task_dependencies : depends_on

    households ||--o{ calendar_events : contains
    profiles ||--o{ calendar_events : creates

    profiles ||--o{ daily_plans : receives
    daily_plans ||--o{ schedule_blocks : contains
    schedule_blocks }o--o| tasks : references
    schedule_blocks }o--o| calendar_events : references

    profiles ||--o{ books : reads
    books ||--o{ reading_sessions : logs
    books ||--o{ book_notes : annotates

    profiles ||--o{ focus_sessions : conducts
    focus_sessions ||--o{ focus_interruptions : records
    profiles ||--o{ focus_blocklists : configures

    profiles ||--o{ screen_time_policies : manages
    screen_time_policies ||--o{ screen_time_unlock_rules : defines
    screen_time_policies ||--o{ unlock_requests : receives
    profiles ||--o{ emergency_overrides : requests

    profiles ||--o{ activity_snapshots : generates
    profiles ||--o{ productivity_reports : summarizes

    profiles ||--o{ ai_conversations : owns
    ai_conversations ||--o{ ai_messages : contains
    profiles ||--o{ ai_memory : stores

    profiles ||--o{ goals : sets
    profiles ||--o{ notifications : receives
    profiles ||--o{ notification_preferences : configures
```

---

## 2. User & Access Control ER Diagram

```mermaid
erDiagram
    auth_users ||--|| profiles : extends
    profiles {
        uuid id PK
        text email
        text display_name
        enum role
        uuid household_id FK
        text timezone
    }
    households {
        uuid id PK
        text name
    }
    household_members {
        uuid id PK
        uuid household_id FK
        uuid profile_id FK
        enum role
    }
    devices {
        uuid id PK
        uuid profile_id FK
        enum platform
        text device_token
        timestamptz last_seen_at
    }

    auth_users ||--|| profiles : "1:1"
    households ||--o{ household_members : "1:N"
    profiles ||--o{ household_members : "1:N"
    profiles ||--o{ devices : "1:N"
```

**Role access matrix:**

| Entity | Student | Parent | Admin |
|--------|---------|--------|-------|
| profiles (own) | R/W | R/W | R/W |
| profiles (others in household) | R | R | R/W |
| tasks (assigned to student) | R/W | R/W | R/W |
| tasks (private notes) | R/W | — | R |
| calendar_events | R/W | R/W | R/W |
| ai_conversations | R/W | — | — |
| ai_messages | R/W | — | — |
| ai_memory | R/W | — | R |
| ai_settings | R/W | — | R/W |
| book_notes (private) | R/W | — | — |
| emergency_overrides | R/W | R | R/W |
| productivity_reports | R/W | — | R |

---

## 3. Task Management ER Diagram

```mermaid
erDiagram
    tasks {
        uuid id PK
        uuid household_id FK
        uuid assigned_to_id FK
        uuid created_by_id FK
        text title
        enum task_type
        enum priority
        enum status
        timestamptz deadline
        int estimated_minutes
        int progress_percent
        enum recurrence_freq
        jsonb recurrence_rule
        text parent_notes
        bool is_private_note
    }
    subtasks {
        uuid id PK
        uuid task_id FK
        text title
        bool is_completed
        int sort_order
    }
    task_dependencies {
        uuid id PK
        uuid task_id FK
        uuid depends_on_task_id FK
    }
    task_attachments {
        uuid id PK
        uuid task_id FK
        text file_name
        text storage_path
        text mime_type
    }

    tasks ||--o{ subtasks : "1:N"
    tasks ||--o{ task_dependencies : "task_id"
    tasks ||--o{ task_dependencies : "depends_on"
    tasks ||--o{ task_attachments : "1:N"
```

---

## 4. Calendar & Planner ER Diagram

```mermaid
erDiagram
    calendar_events {
        uuid id PK
        uuid household_id FK
        uuid created_by_id FK
        text title
        enum category
        timestamptz start_at
        timestamptz end_at
        bool is_all_day
        enum recurrence_freq
        jsonb recurrence_rule
        uuid recurrence_parent_id FK
        int_array reminder_minutes
    }
    daily_plans {
        uuid id PK
        uuid profile_id FK
        date plan_date
        timestamptz generated_at
        text ai_model
        text summary
        bool is_manual_override
    }
    schedule_blocks {
        uuid id PK
        uuid daily_plan_id FK
        enum block_type
        text title
        timestamptz start_at
        timestamptz end_at
        uuid task_id FK
        uuid event_id FK
        int sort_order
        bool is_flexible
    }

    calendar_events ||--o{ calendar_events : "recurrence_parent"
    daily_plans ||--o{ schedule_blocks : "1:N"
    schedule_blocks }o--o| tasks : "optional"
    schedule_blocks }o--o| calendar_events : "optional"
```

**Schedule block types:**

| Type | Source |
|------|--------|
| `task` | Linked to `tasks.id` |
| `event` | Linked to `calendar_events.id` |
| `reading` | AI-estimated reading block |
| `exercise` | AI-estimated exercise block |
| `break` | Scheduled break |
| `free` | Unallocated free time |
| `focus` | Focus mode session |

---

## 5. Reading ER Diagram

```mermaid
erDiagram
    books {
        uuid id PK
        uuid profile_id FK
        text title
        text author
        int total_pages
        int current_page
        bool is_active
        timestamptz started_at
        timestamptz completed_at
    }
    reading_sessions {
        uuid id PK
        uuid book_id FK
        uuid profile_id FK
        int start_page
        int end_page
        int pages_read
        int duration_minutes
        date session_date
    }
    book_notes {
        uuid id PK
        uuid book_id FK
        uuid profile_id FK
        int page_number
        text content
        bool is_private
    }
    reading_streaks {
        uuid id PK
        uuid profile_id FK
        int current_streak
        int longest_streak
        date last_read_date
    }

    books ||--o{ reading_sessions : "1:N"
    books ||--o{ book_notes : "1:N"
    profiles ||--|| reading_streaks : "1:1"
```

**Computed fields (application layer):**

- `pages_today` = SUM(`pages_read`) WHERE `session_date` = today
- `estimated_completion` = `current_page` + (remaining pages / avg pages per day)
- Only one book may have `is_active = true` per profile

---

## 6. Focus & Screen Time ER Diagram

```mermaid
erDiagram
    focus_sessions {
        uuid id PK
        uuid profile_id FK
        enum status
        timestamptz started_at
        timestamptz ended_at
        int planned_minutes
        uuid task_id FK
        bool ai_triggered
        int interruption_count
    }
    focus_interruptions {
        uuid id PK
        uuid focus_session_id FK
        text source
        text source_type
        timestamptz occurred_at
        int duration_seconds
    }
    focus_blocklists {
        uuid id PK
        uuid profile_id FK
        text entry_type
        text pattern
        bool is_active
    }
    screen_time_policies {
        uuid id PK
        uuid profile_id FK
        text app_identifier
        text app_display_name
        int daily_limit_minutes
        int earned_minutes
        int used_minutes
        timestamptz reset_at
        bool is_enabled
    }
    screen_time_unlock_rules {
        uuid id PK
        uuid policy_id FK
        enum task_type
        int unlock_minutes
        int min_progress_percent
    }
    unlock_requests {
        uuid id PK
        uuid profile_id FK
        uuid policy_id FK
        uuid task_id FK
        int requested_minutes
        enum status
    }
    emergency_overrides {
        uuid id PK
        uuid profile_id FK
        uuid policy_id FK
        text reason
        int granted_minutes
        enum status
        timestamptz expires_at
    }

    focus_sessions ||--o{ focus_interruptions : "1:N"
    focus_sessions }o--o| tasks : "optional"
    screen_time_policies ||--o{ screen_time_unlock_rules : "1:N"
    screen_time_policies ||--o{ unlock_requests : "1:N"
    screen_time_policies ||--o{ emergency_overrides : "1:N"
```

**Screen time allowance formula:**

```
available_minutes = daily_limit_minutes + earned_minutes - used_minutes
```

When `available_minutes <= 0`, app restrictions apply until `reset_at`.

---

## 7. Productivity ER Diagram

```mermaid
erDiagram
    activity_snapshots {
        uuid id PK
        uuid profile_id FK
        timestamptz captured_at
        text app_name
        text window_title
        bool is_idle
        int idle_seconds
        text session_type
    }
    productivity_reports {
        uuid id PK
        uuid profile_id FK
        text report_type
        date period_start
        date period_end
        numeric focus_score
        int total_focus_minutes
        int total_idle_minutes
        int coding_minutes
        int study_minutes
        int reading_minutes
        jsonb top_apps
        jsonb recommendations
    }

    profiles ||--o{ activity_snapshots : "1:N"
    profiles ||--o{ productivity_reports : "1:N"
```

**Focus score calculation (0–100):**

```
focus_score = (
    focus_time_weight * (focus_minutes / total_active_minutes) +
    task_completion_weight * (tasks_completed / tasks_planned) +
    interruption_penalty * (1 - interruptions / max_interruptions) +
    reading_consistency_weight * (streak_days / target_streak_days)
) * 100
```

Weights configurable in `user_settings.settings.productivity`.

---

## 8. AI ER Diagram

```mermaid
erDiagram
    ai_conversations {
        uuid id PK
        uuid profile_id FK
        text title
        timestamptz created_at
        timestamptz updated_at
    }
    ai_messages {
        uuid id PK
        uuid conversation_id FK
        text role
        text content
        text model
        int token_count
    }
    ai_memory {
        uuid id PK
        uuid profile_id FK
        enum category
        text key
        jsonb value
        int importance
        timestamptz last_accessed_at
    }
    ai_settings {
        uuid id PK
        uuid profile_id FK
        text active_model
        text_array fallback_models
        numeric temperature
        int max_tokens
        bool proactive_enabled
        time morning_plan_time
    }

    ai_conversations ||--o{ ai_messages : "1:N"
    profiles ||--o{ ai_conversations : "1:N"
    profiles ||--o{ ai_memory : "1:N"
    profiles ||--|| ai_settings : "1:1"
```

**Privacy boundary:** `ai_conversations`, `ai_messages`, and private `book_notes` have RLS policies denying family role entirely.

---

## 9. Sync ER Diagram

```mermaid
erDiagram
    sync_outbox {
        uuid id PK
        text table_name
        uuid record_id
        text operation
        jsonb payload
        timestamptz created_at
        int retry_count
        text last_error
        timestamptz processed_at
    }
    sync_cursors {
        uuid id PK
        text table_name
        timestamptz last_synced_at
        bigint last_sync_version
    }

    sync_outbox }|..|{ ALL_SYNCED_TABLES : "references"
    sync_cursors }|..|{ ALL_SYNCED_TABLES : "tracks"
```

**Synced tables (29):** profiles, households, household_members, devices, tasks, subtasks, task_dependencies, task_attachments, calendar_events, daily_plans, schedule_blocks, books, reading_sessions, book_notes, reading_streaks, focus_sessions, focus_interruptions, screen_time_policies, screen_time_unlock_rules, unlock_requests, emergency_overrides, activity_snapshots, productivity_reports, ai_conversations, ai_messages, ai_memory, ai_settings, goals, notifications, notification_preferences, user_settings, focus_blocklists.

**Local-only tables (2):** sync_outbox, sync_cursors.

---

## 10. Relationship Summary

| Relationship | Cardinality | Notes |
|-------------|-------------|-------|
| Household → Members | 1:N | Multi-role supported |
| Profile → Tasks (assigned) | 1:N | Student is primary assignee |
| Task → Subtasks | 1:N | Ordered by sort_order |
| Task → Dependencies | N:M | Self-referential via junction |
| Daily Plan → Schedule Blocks | 1:N | One plan per day per profile |
| Book → Reading Sessions | 1:N | Multiple sessions per day allowed |
| Focus Session → Interruptions | 1:N | Only during active sessions |
| Screen Time Policy → Unlock Rules | 1:N | Per app configuration |
| Conversation → Messages | 1:N | Chronological ordering |
| Profile → AI Memory | 1:N | Unique by (category, key) |
