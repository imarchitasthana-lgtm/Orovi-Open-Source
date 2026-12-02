# Orovi product and hosting review

September 30, 2026

## Scope and direction

This pass inspected the repository structure, web and hub manifests, architecture and launch documentation, backend configuration and storage wiring, API transport, adaptive planning, migration targeting, and desktop architecture. It is not an exhaustive line-by-line audit, live database security review, or hosted end-to-end certification. Existing uncommitted work was preserved.

The strongest product direction is a dependable daily loop: capture a thought, turn it into an estimated task, propose a realistic day around commitments, focus, and review what changed. Make that loop excellent before expanding the large existing feature surface. AI should explain useful suggestions and leave schedule changes under user control.

## Improvements delivered in this pass

1. API reads retain transient recovery, but POST/PATCH/PUT/DELETE requests are no longer automatically replayed after a network or server failure. A server may have committed a write before its response disappears; tracing request IDs do not provide deduplication.
2. Cancelled reads do not issue the client's recovery retry.
3. The planner validates timezone and planning hours. Editing a timezone no longer changes or crashes the saved schedule preview: displayed times use the plan's stored timezone.
4. Editing proposal inputs invalidates the proposal, preventing approval of hours that no longer match the form. Saved-plan loading finishes before a new proposal can be requested.
5. Chat now checks whether the optional journal service exists before loading journal preferences, preserving chat and partial-response recovery when that service is absent. Privacy checks remain in place when journals are connected.
6. The launch guide now matches Next.js, Python package installation, explicit migration targeting, and the actual Docker entrypoint. Unsupported mobile release instructions and pre-checked readiness claims were removed.

## Hosting recommendation

Keep Supabase for authentication and durable application data. The existing hub has a Supabase/PostgREST storage adapter, so moving databases solely for a free allowance would create migration work without addressing product reliability. Supabase does not replace the FastAPI process or the separately configured cloud AI provider.

Provider terms checked September 30, 2026:

| Option | Free allowance / behavior | Fit for Orovi |
| --- | --- | --- |
| Supabase Free | 500 MB database, 50,000 monthly active users, 1 GB file storage, 5 GB egress; inactivity pause after a week; no automatic backups | Fits a small beta's auth and data; arrange independent backups and restoration tests. MAU allowance is not a throughput guarantee. |
| Render Free web service | Sleeps after 15 minutes idle; wake-up takes about a minute; local filesystem is ephemeral | Can host the Python API for a beta with disclosed delays. Store durable data elsewhere and audit every local write first. |
| Cloudflare Workers Free | 100,000 requests/day and 10 ms CPU per HTTP request | Possible future lightweight API target. The current Uvicorn/SQLAlchemy/local-file application requires adaptation and validation; it is not a drop-in deployment. |

Sources: [Supabase pricing](https://supabase.com/pricing), [Render Free](https://render.com/docs/free), [Workers limits](https://developers.cloudflare.com/workers/platform/limits/).

There is no basis to promise zero compromises on a free tier. For a private beta, Supabase Free plus Render Free is a practical candidate once restart/persistence behavior is verified. For users relying on daily schedules, budget for an always-running API and recoverable data. Supabase Pro starts at $25/month and includes daily backups; API hosting is additional. Recheck pricing before purchase.

Orovi now uses cloud AI. Configure the provider endpoint, model, and API key on the backend; no inference server or model download is needed on user devices. AI provider costs, rate limits, and data policies remain separate from backend hosting. Hosting selection is deferred at the owner's request.

## Next product milestones

| Priority | Outcome | Acceptance evidence |
| --- | --- | --- |
| 1 | Trust saved data | Create/edit on one device, restart the backend, reload on another device, and verify the same records. Demonstrate isolation with two accounts and restore a backup. |
| 2 | One excellent daily loop | A new user can capture a task, add an estimate, review a plan, start focus, and review completion without navigating unrelated features. |
| 3 | Reliable planning under changes | Exercise concurrent approvals, changed calendar events, timezone boundaries, partial failures, and undo after user edits. Existing sequential approval tests are insufficient for concurrency guarantees. |
| 4 | Honest offline behavior | Confirm which browser and desktop operations persist offline, display pending/failed saves clearly, and demonstrate conflict recovery. A hub SQLite cache alone does not establish browser offline support. |
| 5 | Explainable assistance | Show why a task is suggested, let users reject it, and measure acceptance and time saved with consent. Keep core productivity usable when AI is unavailable. |

The older feature inventory and architecture documents describe multiple historical stages. Verify behavior against current code before turning their claims into marketing promises. Avoid treating a large test count as proof of complete cross-device persistence.

## Validation

- Frontend baseline: type check passed; 215 test files / 1,149 tests passed.
- After changes: type check passed; API-client and planner regressions passed (14 tests, including 10 new cases).
- Backend suite: 316 tests passed after the optional journal-service fix. The restricted sandbox stalled test-client startup; running outside it resolved that environment issue. Existing dependency deprecation warnings remain.
- Production Next.js build passed (95 pages generated). Hosted browser flows, live Supabase policies, backup restoration, and desktop compilation were not verified in this pass.

## Cloud-only and signup follow-up — September 30, 2026

- Removed the runtime Ollama provider, model settings and desktop model-download flow. Legacy local model selections now resolve to the configured cloud model; legacy local-AI privacy preferences disable memory rather than silently enabling cloud context.
- The cloud provider reports rate limits and interrupted/malformed streams without replaying requests. Provider credentials remain on the backend. Its availability check reports configuration readiness, not a paid live model probe.
- Conversation rename/delete now persist with account ownership checks. Deletion follows the storage adapter's soft-delete behavior; it removes active history and recall, not underlying message records. Message limits return the most recent context in chronological order.
- Fixed signup parsing for GoTrue's bare-user email-confirmation response and top-level auto-confirmed tokens. Added token validation on the confirmation callback, accurate validation errors, and an account-created/workspace-unavailable recovery message. Session recovery now exchanges the refreshed access token.
- Updated signup/login and public landing presentation to charcoal, ivory and sage; strengthened form contrast, reduced mobile signup friction, removed hardcoded social-proof claims from the landing page, and replaced obsolete local-only privacy claims.
- Final verification: backend 331 tests passed; frontend full suite 1,174 tests passed, plus signup/provider regression suite 21 tests passed after the latest additions. Type checking, targeted cloud Python lint and the production Next.js build passed. Browser inspection covered signup desktop and phone layout. The first build failed while a dev server shared the build directory; rebuilding after stopping that preview succeeded.
- Still unverified: a real signup/confirmation email against running services, deployment callback allowlists, live cloud responses (no provider key configured), and desktop Rust compilation (offline Cargo resolution is blocked by a yanked cached dependency). Containers stayed stopped at the owner's request. Historical docs and marketing plans are not guarantees of shipped functionality.
- See [Pro and product proposal](PRO-AND-PRODUCT-PROPOSAL.md) for the existing $7/month proposal, revised cloud-cost approach and next feature options. Final pricing and those features await agreement; hosting remains deferred.
