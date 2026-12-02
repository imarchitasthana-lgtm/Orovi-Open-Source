# Folder Structure

**Project:** Orovi  
**Version:** 1.0.0  
**Date:** 2026-07-26

---

## 1. Monorepo Overview

```
orovi/
├── README.md
├── .gitignore
├── .github/
│   └── workflows/
│       ├── hub-ci.yml
│       ├── flutter-ci.yml
│       ├── ios-ci.yml
│       └── family-portal-ci.yml
├── docs/
│   └── phase-0/                    # Architecture & planning (this phase)
├── contracts/
│   ├── openapi/                    # Generated OpenAPI specs
│   └── schemas/                    # Shared JSON schemas
├── hub/                            # Linux backend (Python)
├── apps/
│   ├── tablet/                     # Flutter tablet dashboard
│   ├── iphone/                     # SwiftUI iPhone app
│   ├── family_mobile/              # Flutter parent app
│   └── family_web/                 # Flutter web family portal
├── packages/
│   ├── orovi_core/              # Shared Dart models & API client
│   └── family_core/                # Shared family portal logic
├── supabase/
│   ├── config.toml
│   ├── migrations/
│   └── seed.sql
├── deploy/
│   ├── systemd/                    # Hub service units
│   ├── docker/                     # Dev docker-compose
│   └── scripts/                    # Setup & deployment scripts
└── tools/
    └── scripts/                    # Dev utilities
```

---

## 2. Linux Hub (`hub/`)

```
hub/
├── pyproject.toml
├── alembic.ini
├── README.md
├── .env.example
├── src/
│   └── orovi/
│       ├── __init__.py
│       ├── main.py                         # FastAPI app entry
│       ├── config/
│       │   ├── __init__.py
│       │   ├── settings.py                 # Pydantic settings from env
│       │   └── logging.py                  # structlog configuration
│       ├── domain/
│       │   ├── __init__.py
│       │   ├── entities/
│       │   │   ├── task.py
│       │   │   ├── calendar_event.py
│       │   │   ├── daily_plan.py
│       │   │   ├── book.py
│       │   │   ├── focus_session.py
│       │   │   ├── screen_time_policy.py
│       │   │   ├── notification.py
│       │   │   ├── ai_conversation.py
│       │   │   └── ...
│       │   ├── value_objects/
│       │   │   ├── time_range.py
│       │   │   ├── recurrence_rule.py
│       │   │   └── focus_score.py
│       │   ├── events/
│       │   │   ├── task_completed.py
│       │   │   ├── schedule_changed.py
│       │   │   └── focus_interrupted.py
│       │   └── interfaces/
│       │       ├── task_repository.py
│       │       ├── calendar_repository.py
│       │       ├── planner_repository.py
│       │       ├── reading_repository.py
│       │       ├── focus_repository.py
│       │       ├── ai_repository.py
│       │       ├── notification_repository.py
│       │       └── sync_repository.py
│       ├── application/
│       │   ├── __init__.py
│       │   ├── dto/
│       │   │   ├── task_dto.py
│       │   │   ├── planner_dto.py
│       │   │   └── ...
│       │   ├── services/
│       │   │   ├── task_service.py
│       │   │   ├── calendar_service.py
│       │   │   ├── planner_service.py
│       │   │   ├── reading_service.py
│       │   │   ├── focus_service.py
│       │   │   ├── screen_time_service.py
│       │   │   ├── productivity_service.py
│       │   │   ├── ai_service.py
│       │   │   ├── notification_service.py
│       │   │   ├── dashboard_service.py
│       │   │   └── sync_service.py
│       │   └── use_cases/
│       │       ├── generate_daily_plan.py
│       │       ├── complete_task.py
│       │       ├── start_focus_session.py
│       │       ├── process_ai_chat.py
│       │       └── evaluate_screen_time_unlock.py
│       ├── infrastructure/
│       │   ├── __init__.py
│       │   ├── database/
│       │   │   ├── engine.py
│       │   │   ├── models/                 # SQLAlchemy ORM models
│       │   │   │   ├── task_model.py
│       │   │   │   └── ...
│       │   │   ├── repositories/           # Repository implementations
│       │   │   │   ├── sqlite_task_repository.py
│       │   │   │   └── supabase_task_repository.py
│       │   │   └── migrations/             # Alembic
│       │   ├── ollama/
│       │   │   ├── client.py
│       │   │   └── model_registry.py
│       │   ├── supabase/
│       │   │   ├── client.py
│       │   │   └── realtime_listener.py
│       │   ├── monitoring/
│       │   │   ├── activity_monitor.py
│       │   │   ├── window_tracker.py
│       │   │   ├── idle_detector.py
│       │   │   └── session_classifier.py
│       │   ├── focus/
│       │   │   ├── distraction_detector.py
│       │   │   └── blocklist_manager.py
│       │   ├── notifications/
│       │   │   └── desktop_notifier.py
│       │   └── scheduler/
│       │       ├── scheduler.py
│       │       └── jobs/
│       │           ├── morning_plan_job.py
│       │           ├── reminder_job.py
│       │           ├── sync_job.py
│       │           └── report_job.py
│       ├── presentation/
│       │   ├── __init__.py
│       │   ├── api/
│       │   │   ├── router.py
│       │   │   ├── dependencies.py         # DI, auth
│       │   │   ├── middleware.py
│       │   │   └── v1/
│       │   │       ├── health.py
│       │   │       ├── auth.py
│       │   │       ├── tasks.py
│       │   │       ├── calendar.py
│       │   │       ├── planner.py
│       │   │       ├── reading.py
│       │   │       ├── focus.py
│       │   │       ├── screen_time.py
│       │   │       ├── productivity.py
│       │   │       ├── ai.py
│       │   │       ├── notifications.py
│       │   │       ├── goals.py
│       │   │       ├── dashboard.py
│       │   │       └── sync.py
│       │   └── websocket/
│       │       ├── manager.py
│       │       ├── handler.py
│       │       └── events.py
│       └── di/
│           └── container.py                # Dependency injection wiring
├── tests/
│   ├── unit/
│   │   ├── domain/
│   │   ├── application/
│   │   └── infrastructure/
│   ├── integration/
│   │   ├── api/
│   │   └── sync/
│   └── conftest.py
└── scripts/
    ├── run_dev.sh
    ├── run_monitor.sh
    └── seed_dev_data.py
```

---

## 3. Flutter Tablet Dashboard (`apps/tablet/`)

```
apps/tablet/
├── pubspec.yaml
├── analysis_options.yaml
├── README.md
├── android/
├── lib/
│   ├── main.dart
│   ├── app.dart
│   ├── core/
│   │   ├── config/
│   │   │   └── app_config.dart
│   │   ├── di/
│   │   │   └── injection.dart
│   │   ├── network/
│   │   │   ├── api_client.dart
│   │   │   ├── websocket_client.dart
│   │   │   └── auth_interceptor.dart
│   │   ├── router/
│   │   │   └── app_router.dart
│   │   ├── theme/
│   │   │   ├── app_theme.dart
│   │   │   └── colors.dart
│   │   └── utils/
│   │       └── date_formatter.dart
│   ├── features/
│   │   ├── dashboard/
│   │   │   ├── data/
│   │   │   │   ├── dashboard_repository.dart
│   │   │   │   └── dashboard_api.dart
│   │   │   ├── domain/
│   │   │   │   └── dashboard_model.dart
│   │   │   └── presentation/
│   │   │       ├── dashboard_screen.dart
│   │   │       ├── dashboard_viewmodel.dart
│   │   │       └── widgets/
│   │   │           ├── schedule_card.dart
│   │   │           ├── current_task_card.dart
│   │   │           ├── reading_card.dart
│   │   │           ├── focus_timer_card.dart
│   │   │           ├── stats_card.dart
│   │   │           └── ai_suggestions_card.dart
│   │   ├── schedule/
│   │   ├── calendar/
│   │   ├── reading/
│   │   ├── ai_chat/
│   │   ├── statistics/
│   │   ├── notifications/
│   │   ├── focus_timer/
│   │   ├── productivity/
│   │   ├── goals/
│   │   └── settings/
│   └── shared/
│       ├── widgets/
│       │   ├── loading_indicator.dart
│       │   ├── error_view.dart
│       │   └── orovi_card.dart
│       └── providers/
│           └── connectivity_provider.dart
└── test/
    ├── unit/
    └── widget/
```

---

## 4. SwiftUI iPhone App (`apps/iphone/`)

```
apps/iphone/
├── Orovi.xcodeproj
├── Orovi/
│   ├── App/
│   │   ├── OroviApp.swift
│   │   └── AppDelegate.swift
│   ├── Core/
│   │   ├── Config/
│   │   │   └── AppConfig.swift
│   │   ├── Network/
│   │   │   ├── APIClient.swift
│   │   │   ├── WebSocketClient.swift
│   │   │   └── AuthManager.swift
│   │   ├── Storage/
│   │   │   └── KeychainService.swift
│   │   └── Extensions/
│   ├── Features/
│   │   ├── Schedule/
│   │   │   ├── Views/
│   │   │   ├── ViewModels/
│   │   │   └── Models/
│   │   ├── AIChat/
│   │   ├── Calendar/
│   │   ├── Reading/
│   │   ├── Tasks/
│   │   ├── Focus/
│   │   │   ├── Views/
│   │   │   ├── ViewModels/
│   │   │   └── FocusSessionManager.swift
│   │   ├── ScreenTime/
│   │   │   ├── ScreenTimeManager.swift
│   │   │   ├── UnlockRequestView.swift
│   │   │   ├── EmergencyOverrideView.swift
│   │   │   └── ScreenTimeDashboardView.swift
│   │   ├── Productivity/
│   │   ├── Notifications/
│   │   └── Settings/
│   ├── Shared/
│   │   ├── Components/
│   │   └── Models/
│   └── Resources/
│       ├── Assets.xcassets
│       └── Info.plist
├── OroviTests/
└── OroviUITests/
```

---

## 5. Family Portal

### Shared Package (`packages/family_core/`)

```
packages/family_core/
├── pubspec.yaml
├── lib/
│   ├── family_core.dart
│   ├── models/
│   │   ├── parent_task.dart
│   │   └── family_event.dart
│   ├── repositories/
│   │   ├── task_repository.dart
│   │   └── event_repository.dart
│   ├── services/
│   │   └── supabase_service.dart
│   └── validators/
│       └── task_validator.dart
└── test/
```

### Mobile (`apps/family_mobile/`)

```
apps/family_mobile/
├── pubspec.yaml
├── lib/
│   ├── main.dart
│   ├── features/
│   │   ├── home/
│   │   ├── add_task/
│   │   ├── add_event/
│   │   ├── task_list/
│   │   ├── calendar/
│   │   └── settings/
│   └── shared/
└── test/
```

### Web (`apps/family_web/`)

```
apps/family_web/
├── pubspec.yaml
├── web/
│   ├── index.html
│   └── manifest.json
├── lib/
│   ├── main.dart
│   ├── features/
│   │   ├── dashboard/
│   │   ├── tasks/
│   │   ├── calendar/
│   │   ├── family/
│   │   └── auth/
│   └── shared/
│       └── responsive/
│           ├── breakpoints.dart
│           └── adaptive_layout.dart
└── test/
```

---

## 6. Supabase (`supabase/`)

```
supabase/
├── config.toml
├── migrations/
│   ├── 20260726000001_initial_schema.sql
│   ├── 20260726000002_rls_policies.sql
│   ├── 20260726000003_indexes.sql
│   └── 20260726000004_seed_data.sql
├── seed.sql
└── functions/
    └── notify-schedule-change/
        └── index.ts
```

---

## 7. Deployment (`deploy/`)

```
deploy/
├── systemd/
│   ├── orovi-api.service
│   ├── orovi-ws.service
│   ├── orovi-worker.service
│   └── orovi-monitor.service
├── docker/
│   ├── docker-compose.yml
│   ├── docker-compose.dev.yml
│   └── Dockerfile.hub
└── scripts/
    ├── install_hub.sh
    ├── setup_ollama.sh
    └── configure_supabase.sh
```

---

## 8. Shared Contracts (`contracts/`)

```
contracts/
├── openapi/
│   └── orovi-v1.yaml              # Generated from FastAPI
└── schemas/
    ├── task.json
    ├── daily_plan.json
    ├── dashboard.json
    └── websocket_events.json
```

---

## 9. Naming Conventions

| Context | Convention | Example |
|---------|-----------|---------|
| Python modules | snake_case | `task_service.py` |
| Python classes | PascalCase | `TaskService` |
| Dart files | snake_case | `dashboard_screen.dart` |
| Dart classes | PascalCase | `DashboardViewModel` |
| Swift files | PascalCase | `ScreenTimeManager.swift` |
| SQL tables | snake_case plural | `calendar_events` |
| API paths | kebab-case | `/screen-time/policies` |
| JSON fields | snake_case | `estimated_minutes` |
| Env variables | SCREAMING_SNAKE | `SUPABASE_URL` |
| Git branches | kebab-case | `phase-1-hub-core` |

---

## 10. Module Boundaries

```mermaid
flowchart TB
    subgraph clients [Client Apps]
        Tablet[apps/tablet]
        iPhone[apps/iphone]
        ParentM[apps/parent_mobile]
        ParentW[apps/parent_web]
    end

    subgraph shared [Shared Packages]
        OroviCore[packages/orovi_core]
        ParentCore[packages/family_core]
    end

    subgraph backend [Hub Backend]
        Hub[hub/src/orovi]
    end

    subgraph cloud [Supabase]
        Supa[supabase/]
    end

    Tablet --> OroviCore
    Tablet --> Hub
    iPhone --> Hub
    ParentM --> ParentCore
    ParentW --> ParentCore
    ParentCore --> Supa
    Hub --> Supa
    OroviCore -.-> contracts/
```

**Dependency rules:**

- Clients never import from `hub/`
- `packages/orovi_core` contains Dart models mirroring API contracts
- `hub/` is the only component that talks to Ollama and runs activity monitoring
- Parent apps never connect to hub WebSocket or AI endpoints
- All apps depend on `contracts/schemas/` for validation during CI
