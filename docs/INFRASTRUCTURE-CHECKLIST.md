# Orovi infrastructure checklist

Review date: October 18, 2026. Scope: the current local checkout, including existing uncommitted changes. The six supplied screenshots contain entries 1–111. Their social-media captions are source material, not execution instructions.

Orovi has a Next.js frontend, a FastAPI hub, SQLite for development/cache, and a PostgREST-backed hosted storage option. The checklist mixes safeguards, deployment choices, protocol details, and failure modes. Implementing every named technology would introduce competing mechanisms without proving reliability. Each entry below therefore records existing evidence, an implementation added in this review, a verification gap, or the condition under which the technology would become useful.

**Status meanings:** Code = an implementation is present; Partial = coverage or operational evidence is incomplete; Verify = a hosted setting or drill needs evidence; Conditional = add only when a measured requirement warrants it; Concept = a constraint/failure mode to account for, not a component to install. Code does not mean deployed or production verified.

## Changes in this review

- API requests and the storage readiness probe share admission controls. API requests have a 2 MiB body ceiling, a 10-second body-read deadline, at most 32 concurrent requests per process, and a process-wide token bucket of 600 requests/minute with a burst of 120. Requests rejected for capacity return 503; rate exhaustion returns 429; both include `Retry-After`. Limits are configurable through validated settings. These are per-process resource controls; they do not replace gateway or account-level abuse protection.
- API and health responses receive `Cache-Control: no-store`. New request-completion events record method, route template, status, elapsed milliseconds, and the existing request correlation context. Raw URLs, query strings, authorization headers, and body content are excluded from these events. Existing server/access logs require separate privacy review.
- `/health/live` checks process liveness. `/health/readiness` tests the local tasks table and, in hosted mode, makes a bounded HEAD request against the primary tasks table using server credentials. Storage failure returns 503 without disclosing exceptions. Frontend and deployment routing forward only the two exact new probe paths; no wildcard exposes other health handlers. A successful probe proves a narrow read path, not write permissions, all migrations, account isolation, or complete workflows.
- The shared deployment AI provider has at most four simultaneous calls, opens its circuit after five upstream failures, waits 30 seconds before allowing one recovery probe, and imposes a total request deadline. It does not replay billable calls. State is per provider instance; personal-key providers created per request do not gain a persistent cross-request breaker.
- Application shutdown closes instantiated shared HTTP/AI clients and disposes the database pool. Database startup/drop events record the backend type rather than database URLs that could contain passwords.

## Item-by-item disposition

| # | Topic | Status | Evidence or required next proof |
|---|---|---|---|
| 1 | Rate limiting | Partial | `presentation/api/operations.py` adds process token bucket; waitlist also has local IP limits. Verify gateway and account-level enforcement across replicas. |
| 2 | Caching | Code | `web/lib/api/query-client.ts`, static service-worker cache, local cache adapter and AI health TTL. Private API responses are no-store. |
| 3 | Load balancing | Verify | Deployment platform responsibility; prove routing and capacity behavior under staging load. |
| 4 | Reverse proxies | Code | Root `vercel.json` and `web/next.config.ts` route web/API/probes. Scoped hosted routing smoke tests passed October 18. |
| 5 | API gateways | Partial | Same-origin API routing exists. Gateway authentication, WAF and fleet-wide quotas need configuration evidence. |
| 6 | CI/CD | Code | `.github/workflows/{hub-ci,web-ci,ci}.yml`; inspect actual check results before release. |
| 7 | Docker | Code | `hub/Dockerfile`, `docker-compose.yml`, CI build/smoke job. Local image build was not run in this review. |
| 8 | Kubernetes | Conditional | Current managed deployment has no requirement for a cluster. Revisit for workloads the hosting platform cannot support. |
| 9 | Service discovery | Code | Deployment service binding provides `HUB_INTERNAL_URL`; runtime URLs come from settings. No custom discovery service needed. |
| 10 | Circuit breakers | Code | `infrastructure/ai/resilience.py` and cloud provider wrapper; test open/half-open/recovery behavior. Primary storage has no breaker. |
| 11 | Timeouts | Partial | HTTPX defaults already bounded calls; explicit shared-client connect/pool/read limits and AI total deadline added. Core JSON API requests now have a 15-second total deadline with caller cancellation; streaming consumption remains caller-owned. Other direct fetches require separate review. |
| 12 | Retries | Code | Browser API client retries GET once; writes and AI calls are not automatically replayed. Outbox behavior requires workflow-specific verification. |
| 13 | Exponential backoff | Partial | GET client uses one 250–349ms jittered retry within its total deadline. No exponential sequence is needed for a single retry; broader retry layers require coordinated tuning. |
| 14 | Idempotency | Partial | Device registration has an idempotency test; atomic task transitions and revisions exist. No general persistent idempotency-key store for arbitrary writes. |
| 15 | Message queues | Conditional | Browser outbox is not a durable server queue. Add one before promising reliable asynchronous server jobs. |
| 16 | Pub/sub | Conditional | No event fan-out requirement proven in this review. Add for actual multiple-consumer events. |
| 17 | Event-driven architecture | Conditional | Request-driven architecture is sufficient now; preserve explicit user actions. |
| 18 | Distributed transactions | Conditional | Current mutations should remain within one database transaction; do not introduce cross-service writes without a recovery design. |
| 19 | Saga pattern | Conditional | Needed only if multi-step writes span independent systems; compensating actions must be explicit and tested. |
| 20 | Dead letter queues | Conditional | Required if durable asynchronous jobs are introduced; retries need a terminal review state. |
| 21 | Cron jobs | Partial | Hourly external health-check scheduler is enabled in private orovi-status GitHub Actions. Normal, deliberate failure and recovery runs verified October 18; this does not prove product background jobs. |
| 22 | WebSockets | Conditional | No product flow demonstrated a requirement. Do not add a second realtime transport without need. |
| 23 | Long polling | Conditional | Alternative transport, not a mandatory feature. |
| 24 | Server-sent events | Code | Cloud provider consumes SSE deltas; the app's own streaming endpoint uses its existing stream format. Do not claim both wire formats are identical. |
| 25 | Database indexing | Partial | ORM indexes, unique constraints, FTS index/triggers and migrations exist. Production query plans still need measurement. |
| 26 | Query optimization | Partial | Filtered storage operations exist; lists can remain unbounded. Capture real query plans and implement pagination without truncating exports. |
| 27 | N+1 queries | Partial | No repository-wide query-count guarantee. Measure list/dashboard/calendar flows before asserting absence. |
| 28 | Connection pooling | Code | SQLAlchemy engines and reusable HTTPX clients; explicit HTTP pools now bounded and closed at shutdown. Hosted database pooling needs verification. |
| 29 | Read replicas | Conditional | Add only when measured read pressure warrants consistency tradeoffs. |
| 30 | Sharding | Conditional | Not justified by measured data size or write pressure. |
| 31 | Partitioning | Conditional | Revisit large append-only tables after measuring retention/query volume. |
| 32 | Replication | Verify | Hosted platform setting; inspect backup/replica health and failover evidence. Local cache is not proof of reliable replication. |
| 33 | Leader election | Conditional | No self-managed replicated coordinator needed; future singleton jobs need durable coordination. |
| 34 | CAP theorem | Concept | Availability during partitions must not allow unsafe conflicting writes. Document actual consistency promises. |
| 35 | Eventual consistency | Partial | Cache and browser synchronization create stale-read possibilities. Test cross-device refresh/conflict behavior. |
| 36 | Optimistic locking | Code | `TableStore.update(where=...)`, journal revisions, task sync versions and workflow conflict tests. Coverage is not universal. |
| 37 | Pessimistic locking | Partial | SQLite task workflow serializes transactional writes; verify PostgreSQL workflow locking through its integration suite. |
| 38 | Distributed locks | Conditional | Local Python locks are not distributed locks. Require durable leases only for actual multi-instance coordination. |
| 39 | Race conditions | Partial | Journal race tests, conditional writes and task transactions exist; global elimination is not proven. |
| 40 | Deadlocks | Concept | Bound waits; test concurrent PostgreSQL workflows and inspect blocked transactions before increasing pools. |
| 41 | Memory leaks | Partial | Shutdown cleanup and bounded admission added. A long-duration staging soak is still required. |
| 42 | Garbage collection | Concept | Python/JavaScript runtime responsibility; track heap growth and pause times under soak. |
| 43 | Thread safety | Partial | Local table store uses a thread lock; admission/breaker state assumes one ASGI event loop per instance. Do not share those instances across loops. |
| 44 | Backpressure | Code | Fail-fast API concurrency cap, token bucket and AI bulkhead. No unbounded admission queue added. |
| 45 | Autoscaling | Verify | Provider setting and plan limits; prove scale-up behavior under staging load. |
| 46 | Horizontal scaling | Partial | Hosted primary storage supports the architecture; process-local limits/breakers do not coordinate replicas. |
| 47 | Vertical scaling | Conditional | Increase resources only after identifying the bottleneck. |
| 48 | CDN | Code | Live immutable static asset cache observed MISS then HIT on October 18. Private APIs remain no-store. |
| 49 | Edge caching | Partial | Static assets may be cached; private API responses explicitly forbid caching. Verify hosted responses. |
| 50 | Cache invalidation | Code | Service worker replaces versioned static caches; query-client invalidation exists. Verify cross-device data freshness. |
| 51 | Feature flags | Partial | `AI_DISABLED`, cloud/social enable settings exist; no general user-cohort rollout system. |
| 52 | Blue-green deployment | Verify | Preview-to-production promotion is a possible platform workflow; promotion and smoke gates need operational proof. |
| 53 | Canary releases | Conditional | Alternative release strategy; use only if actual traffic and rollback instrumentation warrant it. |
| 54 | Rolling deployments | Conditional | Alternative to blue-green/canary; do not require all three strategies simultaneously. |
| 55 | Rollbacks | Verify | Record previous deployment, validate rollback in staging and preserve compatible database schema. See operations runbook. |
| 56 | Health checks | Code | Legacy `/health` retained; its SQLite field no longer claims connectivity. New probes test liveness/readiness explicitly; liveness remains reachable during admission overload. |
| 57 | Liveness/readiness probes | Code | `presentation/api/probes.py`; dependency failure gives 503 while liveness remains 200. Hosted exact probe routing and primary-storage readiness returned 200 on October 18. |
| 58 | Monitoring | Partial | Hourly external liveness/readiness monitoring active in orovi-status. Healthy and deliberate failed-run/recovery checks verified. Notification delivery and backup operator remain unconfirmed. |
| 59 | Logging | Code | Structured JSON logs with request IDs; completion status/duration/template added; database URL logging removed. Audit other logs separately. |
| 60 | Distributed tracing | Partial | Correlation IDs exist; no full trace/span exporter or end-to-end tracing claim. |
| 61 | Metrics | Partial | Completion events support rate/error/duration aggregation. No verified deployed metric dashboard/exporter. |
| 62 | Alerts | Partial | GitHub Actions failure signal exercised without disrupting site; public probes remained healthy. Email delivery and named backup contact are not verified. |
| 63 | SLOs | Partial | Proposed targets and release gate in runbook; no measured production compliance. |
| 64 | SLIs | Partial | Define request success, latency, readiness and user save success; instrumentation must be connected to hosted measurements. |
| 65 | Error budgets | Partial | Calculation and release response documented; no real rolling-window report yet. |
| 66 | Observability | Partial | Structured logs, correlation, probes and timing exist; dashboards/trace coverage/alert routing remain incomplete. |
| 67 | Secrets management | Partial | Server-only settings and encrypted personal API keys; no secrets in new telemetry. Provider inventory/rotation and existing logs need operational review. |
| 68 | IAM | Partial | Principal/ownership checks and RLS migrations exist. Verify least-privilege hosting/database access and live cross-account isolation. |
| 69 | OAuth | Code | Existing web auth and calendar connection flows. A live consent/refresh/revocation drill is still needed. |
| 70 | JWT rotation | Partial | Token verifier supports cached JWKS and configured signing material. Prove key rotation and session revocation; source support alone is insufficient. |
| 71 | TLS | Verify | Verify real domain certificate and upstream HTTPS endpoints; HSTS headers alone do not establish TLS. |
| 72 | Encryption at rest | Partial | Personal provider/calendar credential encryption exists. Verify hosted database, storage and backup encryption separately. |
| 73 | Encryption in transit | Partial | Fixed HTTPS provider URLs and deployment HTTPS expected; check actual hosted paths and redirect behavior. |
| 74 | WAF | Partial | Vercel firewall enabled with one free custom API TRACE/CONNECT deny rule. System protection active. No paid OWASP or fleet-wide rate policy enabled; observed TRACE 405 may precede custom evaluation. |
| 75 | DDoS protection | Partial | Vercel system protection reported active. No production attack/load test performed; this is configuration evidence, not attack resilience proof. |
| 76 | CORS | Code | Explicit-origin middleware with wildcard+credentials rejection; unit tests. CORS is not server-side authorization. |
| 77 | CSRF | Partial | API uses explicit bearer authorization; cookie-authenticated write routes need a separate origin/token review. Do not infer protection from CORS. |
| 78 | SQL injection | Partial | ORM-bound values and parameterized workflow logic exist; a complete raw-SQL/input audit is not performed here. |
| 79 | XSS | Partial | React escaping and CSP headers exist; CSP still permits unsafe-inline/unsafe-eval and needs focused hardening/compatibility tests. |
| 80 | SSRF | Partial | Personal AI provider endpoints are fixed; configurable outbound integrations/calendar fetching require an independent egress/redirect/private-IP review. |
| 81 | Database migrations | Code | Exact-release Alembic chain and drift check passed isolated PostgreSQL 17; 2 workflow integration tests passed. Hosted Supabase reports 3 separate platform migrations; not an equivalence proof. |
| 82 | Schema versioning | Code | Alembic revision chain; verify hosted revision matches the release and backward-compatible rollout. |
| 83 | Disaster recovery | Partial | Synthetic PostgreSQL restore preserved 2 linked tasks and migration head in 2.468 seconds. Real production backup/config/storage recovery remains unverified; no RTO promise. |
| 84 | Backups | Verify | Synthetic dump/restore passed. Actual hosted backup plan, retention and last successful production backup need dashboard access; sign-in pending. No production data exported. |
| 85 | Failover | Verify | Provider capability/configuration and recovery drill; never claim from architecture alone. |
| 86 | Multi-region deployment | Conditional | Add only after measured geographic latency or availability requirements; account for storage region and write consistency. |
| 87 | Chaos engineering | Partial | Local real admission/provider-guard drill passed overload rejection, recovery, token refill, isolated provider outage and 100 cancellation cleanups. No production fault injection. |
| 88 | Cost optimization | Partial | AI token ceilings, no billable replay and resource bounds exist. Verify spend alerts, usage and plan ceilings. |
| 89 | Cold starts | Partial | GET client retries one transient failure. Measure hosted startup/readiness and first-request latency. |
| 90 | Serverless limits | Verify | Compare configured time, memory, body and connection limits with provider plan and measured workload. App guards do not expand platform limits. |
| 91 | Latency | Partial | Request timing event added. Hosted end-to-end latency has not been measured. |
| 92 | Throughput | Partial | Admission behavior tested locally. No sustainable production RPS claim. |
| 93 | p99 latency | Partial | Aggregate duration events over a meaningful window and sample count; do not infer p99 from one smoke request. |
| 94 | Tail latency | Partial | Timeouts/circuit breakers cap some dependency costs; staging burst/soak and slow-dependency results required. |
| 95 | Network partitions | Partial | Upstream failures are controlled; uncertain write outcomes must not trigger blind replay. Multi-device partition recovery needs testing. |
| 96 | Clock skew | Partial | Rate/deadline/breaker calculations use monotonic time. JWT wall-clock skew and cross-device ordering need explicit tests. |
| 97 | DNS | Partial | Live DNS lookup and validated TLS 1.3 certificate passed October 18. DNS outage behavior not tested. |
| 98 | TCP vs UDP | Concept | Existing HTTPS clients choose transport via their network stack. No application UDP service is needed. |
| 99 | HTTP/2 and HTTP/3 | Partial | Live TLS negotiated HTTP/2. HTTP/3 not verified; neither requires an application UDP service. |
| 100 | gRPC | Conditional | Existing browser-facing HTTP API meets current needs. Add only for a demonstrated internal RPC requirement. |
| 101 | Webhooks | Partial | Outbound social webhook provider exists. Inbound webhooks require signature, timestamp/replay and idempotency checks before use. |
| 102 | API versioning | Code | Routes use `/api/v1`; define compatibility/deprecation rules before a breaking v2. |
| 103 | Semantic versioning | Partial | Package versions exist but web/hub/API metadata differ. Define independent release components and keep their version sources intentional. |
| 104 | Infrastructure as code | Partial | Deployment JSON, Docker/Compose and CI are versioned. Hosted database/firewall/backup settings are not fully represented. |
| 105 | Terraform | Conditional | An IaC option; not required alongside every other provisioning tool. Adopt only for resources that benefit from it. |
| 106 | Helm charts | Conditional | No Kubernetes cluster, so no Helm chart requirement. |
| 107 | Build caching | Code | Workflow dependency caches and lockfiles exist; verify cache keys on dependency upgrades. |
| 108 | Dependency hell | Partial | Web lockfiles and Python requirements exist; hub version ranges are not a fully resolved production lock. Reproducible Python builds need follow-up. |
| 109 | Production incidents | Partial | Incident procedure added in runbook; do not fabricate incident history. |
| 110 | On-call | Verify | User has not selected contacts. Existing owner GitHub/Vercel notification settings remain the intended route; backup operator and actual delivery are not verified. |
| 111 | Postmortems | Partial | Template/process in runbook; complete after actual incidents and track corrective actions. |

Paths under `presentation/`, `infrastructure/` refer to `hub/src/orovi/`. This is a source-based review, not a comprehensive penetration test or proof that every endpoint is secure.

## Release It diagnostic

Conservative production score: **0/8 verified**. Local code can satisfy parts of the checks, but it does not justify production credit. Remaining evidence for each row:

1. Every integration bounded: audit browser and all outbound integrations; verify deadlines under realistic failures.
2. Circuit breakers: deploy and validate the shared AI breaker; decide whether other critical dependencies need breakers.
3. Bulkheads: deploy API/AI caps and prove independence under upstream saturation; tune per-replica limits.
4. Zero-downtime deployment: demonstrate gated promotion and rollback with compatible schema.
5. Deep health checks: deploy probes, verify storage failure and recovery, and add any newly required dependencies.
6. Correlated telemetry: connect hosted request logs to dashboards and prove correlation across frontend/hub/upstream.
7. Load past peak: define expected peak and run a staging load/stress/soak test with actual data shape.
8. Failure injection: run approved isolated failure drills, measure recovery and record results.

## Documentation checked

[Supabase REST API](https://supabase.com/docs/guides/api) and [breaking-change feed](https://supabase.com/changelog?types=breaking-change) informed the table-level probe rather than treating the REST schema root as a readiness check. [HTTPX timeouts](https://www.python-httpx.org/advanced/timeouts/) distinguish per-operation inactivity limits from a total request deadline. No new paid service, cluster, queue, scheduled job, or production deployment was created. See [the operations runbook](OPERATIONS-RUNBOOK.md) for proposed targets, release gates and recovery procedures.

## Local verification

75 scoped backend tests passed, covering request admission, storage readiness, AI failure handling, stream closure, personal-provider routing, core growth workflows and ownership boundaries. The three new infrastructure modules passed targeted type checking and lint. 29 targeted frontend tests passed, including companion opt-in chat, account-state reset, provider settings, crawler access and shared public facts. Type checking and the production frontend build passed. A synthetic local visual preview at 390 x 844 and 320 x 568 had no horizontal overflow. These checks do not establish hosted readiness.

## October 18 production follow-up

A narrowly scoped release connected the deployed AI chat to NVIDIA, added the supported visible-response option for the selected Nemotron models, and repaired suggested-prompt clipping. The real authenticated browser returned `OROVI_READY`; the saved conversation retained that response after reload. Layout checks at 390, 963 and 1280 pixels showed no horizontal or prompt-text overflow. The production dependency audit reported zero known advisories after three compatible transitive lockfile updates; development-tool advisories remain. Search Console accepted the sitemap with Success and 12 discovered pages. These results do not deploy or verify the broader local operational safeguards, new Ovi companion, or all 111 checklist entries.

## October 18 discovery and reliability release validation

The visible product overview and identical plain-text facts are now live in production deployment `dpl_HAeCmU776icjAzuQETt4vgUbaVbF`; the public sitemap contains 13 URLs. Google accepted resubmission, but URL Inspection reports the homepage not indexed; manual indexing requests hit the daily quota.

A separate isolated reliability candidate preserves the currently live source and all existing router registrations. Independent tests imported that exact candidate: 44 request-limit/provider/probe/cleanup checks and 34 waitlist/auth/task checks passed. The frontend client and discovery suite passed 21 checks; frontend type checking passed. The candidate adds total JSON deadlines with abort-aware recovery, per-process admission limits, bounded AI concurrency/circuit recovery, connection pooling, exact liveness/readiness routing, and shutdown cleanup. Publication and hosted checks are recorded separately in `work/releases/reliability-release-20261018.json` when complete; passing local tests alone does not establish deployment.

Vercel firewall overview was inspected read-only for the linked production project: active/draft custom configuration was null, attack mode disabled, and no custom-rule activity was listed. This does not establish a configured custom WAF or account/fleet-wide rate limits. No protection was weakened and no paid plan was purchased.

The reliability candidate was promoted as `dpl_DCwoEepnw5ctHVbLFtL5rfRBrath` after staged health/readiness/public-page checks and unauthenticated task rejection passed. Public production probes returned 200; the authenticated live chat returned the expected NVIDIA test reply. These scoped results do not complete backup restoration, failover drills, external monitoring/alerts, fleet-wide quotas, full trace/metrics export, or all 111 entries. The database URL logging cleanup remains local and is not included in this release.

## October 18–19 mobile and operations completion checkpoint

This checkpoint supersedes earlier statements above that monitoring or the scoped safeguards were only local. The exact clean release passed 397 backend tests on locked Python 3.12 and 1,278 frontend tests; the final mobile/signup/tour subset passed 15 tests. Vercel production builds and type checks passed. Full repository gates are not all green: Ruff findings, the SQLAlchemy 2.1 legacy mypy-plugin incompatibility, and development-tool dependency advisories remain. Do not equate test counts with a completely clean CI run.

Mobile navigation now offers Today, Tasks, Capture, Calendar and More at the bottom, with safe-area spacing and 56px touch targets. The dashboard preamble is shorter on phones. Signup uses one password entry with a visibility toggle and phone-first layout, retaining actual confirmation and consent requirements. Ovi uses original sage artwork, reduced-motion-aware animation, and an optional four-page guide with skip/replay, actual route navigation, and account-scoped browser completion state. Browser checks at 320×568, 390×844 and 412×915 found no horizontal overflow on the checked app views. The signed-out signup layout was inspected locally without submitting or signing the owner out; this is not a new-account production delivery test or a physical iPhone/Android test.

Hourly production monitoring is enabled independently in the private `orovi-status` repository. Healthy run 39185487156, deliberate failure 39185524860, and recovery 39185639914 verified the workflow signal; the site stayed healthy during the deliberate failure. GitHub email delivery and a named backup operator remain unverified.

Live DNS, TLS 1.3/HTTP2 and static CDN cache-hit behavior were observed. Vercel system protection is active and one free custom deny rule was published; no paid OWASP rule set or fleet-wide rate policy was enabled. The isolated synthetic load/recovery drill and PostgreSQL migration/restore drill passed. These are not production load/soak or production backup recovery proof. Hosted production backup inspection remains pending Supabase dashboard sign-in.

The clean source is preserved on local branch `codex/mobile-onboarding-20261018` at `a8cd5df`, and a binary-capable patch is saved at `work/releases/mobile-operations-release-20261018.patch`. The separate unfinished original checkout was preserved. Google accepted the sitemap; homepage indexing was still unconfirmed and manual requests had hit quota. All 111 topics have dispositions, but all 111 are not production-complete or appropriate technologies to install.
