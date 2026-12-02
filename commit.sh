#!/bin/bash
cd ~/Projects/Orovi/Orovi
git add -A
git commit -m "feat: complete Widget API endpoints (Track A) + fix referral service

- Added missing services to container: health_service, storage_service, capture_service, usage_service
- Fixed AIService.get_status() for model info widget
- Fixed IntegrationService.get_sync_status() for sync widget
- Fixed briefing endpoint to handle dict return from BriefingService
- Fixed integration status widget to match Pydantic schema (name vs label)
- Fixed usage tokens endpoint to access dict keys properly
- All widget endpoints now return 200 with valid data:
  - /api/v1/widgets/status (hub, model, storage, sync)
  - /api/v1/widgets/briefing/{morning,evening} (calendar, tasks, health, focus)
  - /api/v1/widgets/capture/inbox (capture items)
  - /api/v1/widgets/focus (personal focus data)
  - /api/v1/widgets/integrations/status (connections, sync progress, unread)
  - /api/v1/widgets/usage/tokens (daily/weekly/monthly token budgets)
  - /api/v1/widgets/ws (WebSocket for real-time updates)
- All 280 hub tests pass, all 1149 web tests pass"