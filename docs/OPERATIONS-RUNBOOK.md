# Operate and recover Orovi

Use this runbook to validate a release, investigate a failure, and record recovery evidence. It describes procedures, not completed production drills. Pair it with [the 111-item infrastructure checklist](INFRASTRUCTURE-CHECKLIST.md).

## Configure request boundaries

The hub accepts these positive settings. Defaults protect a single process; determine production values from staging measurements and provider limits.

| Setting | Default | Purpose |
|---|---|---|
| `MAX_REQUEST_BODY_BYTES` | 2097152 | Reject oversized API bodies before handlers run. |
| `REQUEST_BODY_TIMEOUT_SECONDS` | 10 | Stop waiting for an incomplete body. |
| `MAX_CONCURRENT_REQUESTS` | 32 | Reject excess active API requests with 503. |
| `REQUESTS_PER_MINUTE` | 600 | Refill a process-wide token bucket. |
| `REQUEST_BURST` | 120 | Maximum process burst before 429. |
| `AI_REQUEST_TIMEOUT_SECONDS` | 60 | Bound a complete deployment AI request, including streaming. |

The deployment AI adapter allows four simultaneous calls per instance. Five consecutive provider failures open its circuit; after 30 seconds one call can test recovery. These safeguards do not coordinate across replicas or persist across restarts. Personal-key provider instances do not have a persistent cross-request circuit. Set gateway quotas and provider spending limits separately.

A rejected request is not the same as a failed save. After a connection failure during a write, check the saved state before resubmitting. Do not replay writes or paid AI calls automatically without a persistent idempotency design.

## Verified operations update — October 18, 2026

The private `imarchitasthana-lgtm/orovi-status` repository runs hourly public liveness/readiness probes independently from application deployments. Healthy run 39185487156, deliberate failed-run drill 39185524860 and normal recovery run 39185639914 are recorded. The deliberate failure affects the workflow only. GitHub notification delivery and a backup operator remain unverified.

The currently deployed clean release uses these actual environment names: `REQUEST_LIMITS_MAX_BODY_BYTES`, `REQUEST_LIMITS_BODY_TIMEOUT_SECONDS`, `REQUEST_LIMITS_MAX_CONCURRENT`, `REQUEST_LIMITS_REQUESTS_PER_MINUTE`, and `REQUEST_LIMITS_BURST`. The table above describes equivalent fields in the separate unfinished local checkout; do not use its aliases to tune this production release. `AI_REQUEST_TIMEOUT_SECONDS` is shared by both.

An isolated PostgreSQL 17 migration/drift check and synthetic dump/restore passed. This verifies tooling with synthetic records, not production backup availability, retention, RPO or RTO. Supabase dashboard sign-in is still needed for backup inspection. Do not restore over production.

## Validate a release

Before you begin, identify the exact commit, staging URL, previous deployment, migration target, and isolated test accounts. Never apply a migration to an inferred database. Use a staging database with synthetic records.

1. Run backend and frontend checks for the changed surfaces. Confirm the migration chain against an isolated PostgreSQL instance.
2. Request `/health/live`. Confirm HTTP 200 and `data.status = alive`.
3. Request `/health/readiness`. Confirm HTTP 200 and `data.status = ready`. This checks a narrow storage read path; separately verify create/edit/read and account isolation.
4. Verify that only `/health`, `/health/live` and `/health/readiness` are explicitly forwarded to the hub. Do not expose other legacy `/health/*` handlers through a wildcard route.
5. Use two test accounts to create and edit a goal, weekly outcome, task and evidence record. Confirm each account cannot access the other's records. Verify a stale edit returns a conflict rather than overwriting newer data.
6. Verify provider selection with a test account's chosen provider, a minimal explicit prompt and visible billing disclosure. Remove the test key afterwards. Do not put keys into terminal history, screenshots or reports.
7. Check API responses for `Cache-Control: no-store`, request IDs and expected CORS headers. Check static assets separately for appropriate caching.
8. Confirm completion events reach the log system. Aggregate counts, 5xx rates and duration by route template. Exclude personal data and raw URLs from dashboards.
9. Promote only when the checks pass and backup/rollback evidence is available. Recheck the same user flows on the promoted deployment before declaring success.

## Set measurable targets

Proposed beta targets require operator adoption and measurement; they are not guarantees to users.

- Core API availability: 99.5% over a rolling 30-day window. Eligible requests exclude invalid input and authentication failures. Include capacity-rejected 503 responses. Review 429s separately so throttling cannot conceal overload.
- Core reads and saves: p95 under 1 second and p99 under 3 seconds after a warm start, measured at the edge. Track cold starts separately and show their contribution to total user latency.
- AI: show progress or a controlled error within the configured deadline. Measure AI separately from core saves; provider downtime must not take down task/calendar/journal operations.
- Recovery objectives to validate: RPO no more than 24 hours and RTO no more than 4 hours. Do not publish these as commitments until backup retention and restore drills demonstrate them.

For availability, the error-budget fraction is `1 - 0.995 = 0.005`; the time equivalent is 216 minutes in 30 days. Request-based availability budgets use eligible request counts instead. Keep the two measures distinct. Pause optional releases after exhausting the adopted budget, and prioritize the cause of failures.

Connect external liveness/readiness checks and error/latency alerts to a named primary and backup contact. Test notification delivery. An alert with no confirmed receiver does not satisfy monitoring readiness.

## Measure capacity in staging

Define expected peak traffic before selecting load. Use synthetic records with realistic task/calendar/journal volumes and an isolated provider stub.

1. Run baseline reads and explicit test-account writes at expected peak for 15 minutes. Record request rate, errors, p50/p95/p99, active requests, memory and database/HTTP connection usage.
2. Ramp to twice the expected peak. Confirm excess traffic receives bounded 429/503 responses with `Retry-After`, memory remains bounded and requests recover after load drops.
3. Simulate slow/unavailable AI in an isolated test environment. Confirm the breaker opens and one recovery probe closes it, while core saves continue.
4. Run a 24-hour soak at a sustainable load. Check heap growth, connection count and leaked tasks. A short unit test does not substitute for a soak.
5. Record limits and bottlenecks, then tune. Do not increase a pool until its dependency can sustain the added load.

Local automated tests exercise mocked storage/provider failures, chunked-body limits, slow request bodies, concurrency overload and cancellation. Production failure injection requires a separate explicit plan and authorization; this runbook does not authorize it.

## Verify backups and restore

1. Record the hosted database backup schedule, retention, last successful backup and any point-in-time recovery window. Inspect the actual plan rather than assuming it includes these features.
2. Store any exported backup encrypted, outside the production instance, with access restricted to the recovery operators. Record key ownership and rotation without including secrets here.
3. Restore a selected backup into an isolated recovery environment. Do not overwrite production.
4. Verify migration revision, representative record counts, relational links, login behavior and cross-account ownership. Include storage objects and external configuration if they are required to recover the app; a database backup does not cover every dependency.
5. Measure lost data interval and elapsed restoration time. Record whether the proposed RPO/RTO were met. Do not switch traffic or destroy the recovery environment without an explicit deployment decision.

## Handle an incident

1. Name an incident owner and record UTC start time, observed symptoms, affected user flows and deployment ID.
2. Check live/readiness separately. Inspect request IDs and route-template error/latency trends. Keep prompts, tokens, health entries and journal text out of incident notes.
3. If AI is failing, disable AI using the existing deployment control and preserve core workflows. If a new release is the cause, select the known previous deployment and verify schema compatibility before rollback.
4. Prefer routing traffic to a known-good deployment over destructive database downgrade. Use additive migrations and preserve newer columns until old code no longer depends on them.
5. Confirm recovery through actual affected test-account flows, not a green liveness result alone.
6. Record recovery time and remaining data-integrity concerns. Communicate the impact and known limits truthfully; contacting users is a separate authorized action.

## Record a postmortem

After recovery, record impact and duration; a timestamped timeline; contributing technical and process conditions; what detected the failure; which safeguards worked; and corrective actions with an owner, due date and verification evidence. Avoid blame and hypothetical customer counts. Close each action only after its fix or drill is verified.

## Release evidence still required

Hosted routing, WAF/rate policies, backup/restore results, notification delivery, capacity/soak measurements, account isolation and deployed provider behavior remain separate evidence requirements. Fill these from actual checks; do not turn this procedure into a completed checklist by assumption.
