# API Specification

**Project:** Orovi  
**Version:** 1.0.0  
**Date:** 2026-07-26  
**Base URL:** `https://{hub-host}:8000/api/v1`  
**WebSocket:** `wss://{hub-host}:8001/ws/v1`

---

## 1. Conventions

### 1.1 Authentication

All endpoints except `/health` and `/auth/device-register` require:

```
Authorization: Bearer <supabase_jwt>
```

### 1.2 Response Format

Success:

```json
{
  "data": { },
  "meta": {
    "request_id": "uuid",
    "timestamp": "2026-07-26T12:00:00Z"
  }
}
```

Paginated:

```json
{
  "data": [],
  "meta": {
    "request_id": "uuid",
    "timestamp": "2026-07-26T12:00:00Z",
    "pagination": {
      "page": 1,
      "page_size": 20,
      "total_count": 142,
      "total_pages": 8
    }
  }
}
```

Error (RFC 7807):

```json
{
  "type": "https://orovi.os/errors/validation",
  "title": "Validation Error",
  "status": 422,
  "detail": "deadline must be in the future",
  "instance": "/api/v1/tasks",
  "request_id": "uuid"
}
```

### 1.3 Common Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `page` | int | Page number (default 1) |
| `page_size` | int | Items per page (default 20, max 100) |
| `sort` | string | Sort field (prefix `-` for desc) |
| `since` | ISO8601 | Return records updated after timestamp (sync) |

---

## 2. Health & System

### GET /health

No auth required.

**Response 200:**

```json
{
  "data": {
    "status": "healthy",
    "version": "1.0.0",
    "ollama": {
      "reachable": true,
      "active_model": "qwen2.5:7b"
    },
    "database": {
      "sqlite": "connected",
      "supabase": "connected"
    },
    "sync": {
      "last_sync_at": "2026-07-26T11:55:00Z",
      "pending_count": 0
    }
  }
}
```

### GET /system/models

List available Ollama models.

**Response 200:**

```json
{
  "data": {
    "models": [
      {
        "name": "qwen2.5:7b",
        "size_bytes": 4683087336,
        "modified_at": "2026-07-20T10:00:00Z"
      }
    ],
    "active_model": "qwen2.5:7b"
  }
}
```

---

## 3. Authentication & Devices

### POST /auth/device-register

Register a client device with the hub.

**Request:**

```json
{
  "name": "Lenovo Tablet",
  "platform": "tablet",
  "device_token": "fcm-token-optional"
}
```

**Response 201:**

```json
{
  "data": {
    "device_id": "uuid",
    "hub_token": "device-scoped-jwt"
  }
}
```

### GET /auth/me

**Response 200:**

```json
{
  "data": {
    "id": "uuid",
    "email": "student@example.com",
    "display_name": "Alex",
    "role": "student",
    "household_id": "uuid",
    "timezone": "America/New_York"
  }
}
```

---

## 4. Tasks

### GET /tasks

**Query:** `status`, `task_type`, `priority`, `assigned_to_id`, `deadline_before`, `deadline_after`, `since`

**Response 200:** Paginated list of tasks with embedded subtask counts.

### POST /tasks

**Roles:** student, parent

**Request:**

```json
{
  "title": "Math homework — Chapter 7",
  "description": "Complete exercises 1-20",
  "task_type": "homework",
  "priority": "high",
  "deadline": "2026-07-27T23:59:00Z",
  "estimated_minutes": 45,
  "assigned_to_id": "uuid",
  "family_notes": "Focus on word problems",
  "recurrence_freq": "none",
  "subtasks": [
    { "title": "Read chapter", "sort_order": 0 },
    { "title": "Complete exercises", "sort_order": 1 }
  ]
}
```

**Response 201:** Created task with subtasks.

**Side effects:** Triggers schedule reorganization; emits WebSocket `schedule.updated`.

### GET /tasks/{task_id}

**Response 200:** Task with subtasks, dependencies, attachments.

### PATCH /tasks/{task_id}

**Request:** Partial update of any mutable field including `progress_percent`, `status`.

**Side effects:** Task completion triggers screen time unlock evaluation.

### DELETE /tasks/{task_id}

Soft delete. **Response 204.**

### POST /tasks/{task_id}/complete

**Request:**

```json
{
  "progress_percent": 100
}
```

**Response 200:**

```json
{
  "data": {
    "task": { },
    "unlock_grants": [
      {
        "app_display_name": "Instagram",
        "granted_minutes": 15
      }
    ]
  }
}
```

---

## 5. Calendar

### GET /calendar/events

**Query:** `start_date`, `end_date`, `category`, `since`

### POST /calendar/events

**Roles:** student, parent

**Request:**

```json
{
  "title": "Soccer Practice",
  "category": "sports",
  "start_at": "2026-07-28T16:00:00Z",
  "end_at": "2026-07-28T17:30:00Z",
  "location": "Community Field",
  "recurrence_freq": "weekly",
  "recurrence_rule": { "days_of_week": ["tuesday", "thursday"] },
  "reminder_minutes": [60, 15]
}
```

### PATCH /calendar/events/{event_id}

### DELETE /calendar/events/{event_id}

---

## 6. Daily Planner

### GET /planner/today

**Response 200:**

```json
{
  "data": {
    "plan": {
      "id": "uuid",
      "plan_date": "2026-07-26",
      "summary": "Heavy homework day. Reading and exercise scheduled after 3 PM.",
      "generated_at": "2026-07-26T06:00:05Z",
      "ai_model": "qwen2.5:7b"
    },
    "blocks": [
      {
        "id": "uuid",
        "block_type": "task",
        "title": "Math homework — Chapter 7",
        "start_at": "2026-07-26T09:00:00Z",
        "end_at": "2026-07-26T09:45:00Z",
        "task_id": "uuid",
        "is_flexible": true
      },
      {
        "id": "uuid",
        "block_type": "reading",
        "title": "Atomic Habits — 15 pages",
        "start_at": "2026-07-26T15:30:00Z",
        "end_at": "2026-07-26T16:00:00Z",
        "is_flexible": true
      }
    ],
    "current_block": { },
    "stats": {
      "total_scheduled_minutes": 480,
      "completed_minutes": 120,
      "free_minutes": 90
    }
  }
}
```

### GET /planner/{date}

Same structure for a specific date.

### POST /planner/regenerate

Force AI to regenerate today's plan.

**Request:**

```json
{
  "plan_date": "2026-07-26",
  "preserve_completed": true
}
```

**Response 200:** New plan and blocks.

### PATCH /planner/blocks/{block_id}

Manual schedule adjustment.

**Request:**

```json
{
  "start_at": "2026-07-26T10:00:00Z",
  "end_at": "2026-07-26T10:45:00Z"
}
```

---

## 7. Reading

### GET /reading/books

### POST /reading/books

### GET /reading/books/active

Returns the currently active book with computed stats.

**Response 200:**

```json
{
  "data": {
    "book": {
      "id": "uuid",
      "title": "Atomic Habits",
      "author": "James Clear",
      "total_pages": 320,
      "current_page": 87
    },
    "pages_today": 12,
    "current_streak": 5,
    "longest_streak": 14,
    "estimated_completion_date": "2026-08-15",
    "percent_complete": 27.2
  }
}
```

### POST /reading/sessions

**Request:**

```json
{
  "book_id": "uuid",
  "start_page": 87,
  "end_page": 99,
  "duration_minutes": 25
}
```

**Side effects:** Updates book current_page, streak, triggers notifications on milestones.

### GET /reading/books/{book_id}/notes

### POST /reading/books/{book_id}/notes

---

## 8. Focus

### GET /focus/sessions/active

**Response 200:** Active focus session or `null`.

### POST /focus/sessions

Start a focus session.

**Request:**

```json
{
  "planned_minutes": 45,
  "task_id": "uuid",
  "ai_triggered": false
}
```

### PATCH /focus/sessions/{session_id}

Update status: `paused`, `completed`, `cancelled`.

### POST /focus/sessions/{session_id}/interruptions

Log a distraction (typically called by Linux monitor).

**Request:**

```json
{
  "source": "youtube.com",
  "source_type": "website",
  "duration_seconds": 120
}
```

### GET /focus/blocklist

### PUT /focus/blocklist

Replace entire blocklist.

---

## 9. Screen Time

### GET /screen-time/policies

**Response 200:** All policies with computed `available_minutes`.

### POST /screen-time/policies

**Roles:** student

**Request:**

```json
{
  "app_identifier": "com.burbn.instagram",
  "app_display_name": "Instagram",
  "daily_limit_minutes": 60
}
```

### PATCH /screen-time/policies/{policy_id}

### GET /screen-time/unlock-requests

### POST /screen-time/unlock-requests

**Request:**

```json
{
  "policy_id": "uuid",
  "task_id": "uuid",
  "requested_minutes": 15
}
```

### POST /screen-time/emergency-overrides

**Request:**

```json
{
  "policy_id": "uuid",
  "reason": "Need to contact coach about practice time",
  "granted_minutes": 10
}
```

**Response 201:**

```json
{
  "data": {
    "override": {
      "id": "uuid",
      "status": "active",
      "expires_at": "2026-07-26T13:10:00Z"
    }
  }
}
```

### GET /screen-time/overrides/analytics

**Response 200:**

```json
{
  "data": {
    "total_overrides_30d": 3,
    "average_duration_minutes": 12,
    "most_common_reasons": [
      { "reason_category": "communication", "count": 2 }
    ],
    "pattern_alert": null
  }
}
```

---

## 10. Productivity

### GET /productivity/summary

**Query:** `period` (today, week, month)

**Response 200:**

```json
{
  "data": {
    "focus_score": 78.5,
    "focus_minutes": 245,
    "idle_minutes": 67,
    "coding_minutes": 120,
    "study_minutes": 85,
    "reading_minutes": 40,
    "top_apps": [
      { "name": "code", "minutes": 120 },
      { "name": "firefox", "minutes": 45 }
    ],
    "trend": {
      "focus_score_delta": 5.2,
      "direction": "up"
    }
  }
}
```

### GET /productivity/reports

**Query:** `report_type`, `period_start`, `period_end`

### GET /productivity/activity

**Query:** `start_at`, `end_at` (for detailed timeline)

---

## 11. AI

### GET /ai/conversations

**Roles:** student only

### POST /ai/conversations

Create new conversation.

### GET /ai/conversations/{conversation_id}/messages

### POST /ai/chat

Send message and receive AI response.

**Request:**

```json
{
  "conversation_id": "uuid",
  "message": "What should I focus on this afternoon?",
  "stream": false
}
```

**Response 200:**

```json
{
  "data": {
    "message": {
      "id": "uuid",
      "role": "assistant",
      "content": "Based on your schedule, prioritize math homework first...",
      "model": "qwen2.5:7b"
    },
    "actions": [
      {
        "type": "schedule_update",
        "description": "Moved reading block to 4 PM"
      }
    ]
  }
}
```

### POST /ai/chat/stream

Server-Sent Events stream of response tokens.

### GET /ai/memory

**Query:** `category`

### POST /ai/memory

### PATCH /ai/settings

**Roles:** student only

**Request:**

```json
{
  "active_model": "qwen3:8b",
  "fallback_models": ["qwen2.5:7b", "gemma2:9b"],
  "temperature": 0.7,
  "proactive_enabled": true,
  "morning_plan_time": "06:00"
}
```

### GET /ai/suggestions

Proactive AI suggestions for the current moment.

**Response 200:**

```json
{
  "data": {
    "suggestions": [
      {
        "type": "focus",
        "priority": "high",
        "message": "You have 45 minutes before soccer. Start math homework now.",
        "action": "start_focus_session",
        "action_payload": { "task_id": "uuid", "minutes": 45 }
      }
    ]
  }
}
```

---

## 12. Notifications

### GET /notifications

**Query:** `is_read`, `type`, `since`

### PATCH /notifications/{notification_id}/read

### POST /notifications/read-all

### GET /notifications/preferences

### PUT /notifications/preferences

---

## 13. Goals

### GET /goals

### POST /goals

### PATCH /goals/{goal_id}

### DELETE /goals/{goal_id}

---

## 14. Dashboard

### GET /dashboard

Aggregated endpoint for tablet/phone dashboard. Combines planner, active task, reading, focus, productivity, goals, and suggestions in a single call.

**Response 200:**

```json
{
  "data": {
    "schedule": { },
    "current_task": { },
    "reading": { },
    "focus_session": { },
    "productivity_summary": { },
    "screen_time": { },
    "goals": [],
    "ai_suggestions": [],
    "unread_notifications_count": 3
  }
}
```

---

## 15. Sync

### GET /sync/status

**Response 200:**

```json
{
  "data": {
    "is_online": true,
    "last_sync_at": "2026-07-26T12:00:00Z",
    "pending_outbox_count": 0,
    "conflict_count": 0,
    "tables": [
      {
        "table_name": "tasks",
        "last_synced_at": "2026-07-26T12:00:00Z",
        "pending_count": 0
      }
    ]
  }
}
```

### POST /sync/trigger

Manually trigger sync cycle.

### GET /sync/changes

**Query:** `since` (required), `tables` (optional comma-separated)

Returns all records modified since timestamp for client-side reconciliation.

---

## 16. WebSocket Protocol

### Connection

```
wss://{hub-host}:8001/ws/v1?token={jwt}
```

### Client → Server Messages

```json
{ "type": "subscribe", "channels": ["dashboard", "notifications", "focus"] }
{ "type": "ping" }
{ "type": "unsubscribe", "channels": ["focus"] }
```

### Server → Client Events

| Event | Payload | Description |
|-------|---------|-------------|
| `schedule.updated` | `{ plan_id, blocks[] }` | Daily plan changed |
| `task.updated` | `{ task }` | Task modified |
| `task.completed` | `{ task, unlock_grants[] }` | Task finished |
| `focus.started` | `{ session }` | Focus session began |
| `focus.interruption` | `{ session_id, source }` | Distraction detected |
| `focus.ended` | `{ session, summary }` | Focus session ended |
| `notification.new` | `{ notification }` | New notification |
| `reading.updated` | `{ book, streak }` | Reading progress changed |
| `screen_time.updated` | `{ policies[] }` | Allowance changed |
| `ai.suggestion` | `{ suggestion }` | Proactive AI message |
| `sync.completed` | `{ timestamp, count }` | Sync cycle finished |
| `pong` | `{ timestamp }` | Heartbeat response |

**Example:**

```json
{
  "type": "schedule.updated",
  "timestamp": "2026-07-26T12:05:00Z",
  "payload": {
    "plan_id": "uuid",
    "blocks": []
  }
}
```

---

## 17. Family Portal (Supabase Direct)

Family apps use Supabase PostgREST directly with RLS. Equivalent operations:

| Action | Supabase Table | Method |
|--------|---------------|--------|
| Add chore | `tasks` | INSERT (role=family, task_type=chore) |
| Add homework | `tasks` | INSERT |
| Add event | `calendar_events` | INSERT |
| Set priority | `tasks` | UPDATE priority |
| Add deadline | `tasks` | UPDATE deadline |
| Add notes | `tasks` | UPDATE family_notes |

Family apps do **not** call hub AI or conversation endpoints.

---

## 18. Error Codes

| HTTP Status | Type | When |
|-------------|------|------|
| 400 | `bad_request` | Malformed request |
| 401 | `unauthorized` | Missing/invalid JWT |
| 403 | `forbidden` | Role lacks permission |
| 404 | `not_found` | Resource not found |
| 409 | `conflict` | Sync conflict or duplicate |
| 422 | `validation_error` | Invalid field values |
| 429 | `rate_limited` | Too many AI requests |
| 503 | `service_unavailable` | Ollama unreachable |

---

## 19. Rate Limits

| Endpoint Group | Limit |
|----------------|-------|
| AI chat | 30 requests/minute |
| Planner regenerate | 5 requests/hour |
| General API | 300 requests/minute |
| WebSocket messages | 60/minute |

---

## 20. OpenAPI

The canonical OpenAPI 3.1 spec will be generated from FastAPI at `/api/v1/openapi.json` during Phase 1 implementation. This document serves as the design-time contract.
