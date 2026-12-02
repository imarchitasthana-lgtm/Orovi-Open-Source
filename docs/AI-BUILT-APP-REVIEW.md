# Orovi reliability review — October 1, 2026

This review inspected Orovi’s backend, account boundaries, dashboard, settings, public preview, dependencies, and deployment checks. The strongest usable flow is typed capture → tasks with time estimates → a reviewed daily plan → focus → reflection. A broad public-launch claim is premature: delivery of account emails, the live cloud-AI path, recovery from backups, and real-user usability still need verification. This is a targeted review, not a security certification or evidence of customer demand.

## Research

Veracode's [2025 study](https://www.veracode.com/resources/analyst-reports/2025-genai-code-security-report/) reported security flaws in 45% of its AI-generated-code tests. That measures its test samples, not the percentage of deployed AI-built apps that are vulnerable. [OWASP's 2025 risk categories](https://top10.owasp.org/2025/0x00_2025-Introduction/) emphasize access control, configuration, dependencies, authentication, and handling failures. Those are useful review areas for Orovi alongside functional correctness and truthful UI.

## Confirmed issues and fixes

| Issue | Impact | Change and evidence |
| --- | --- | --- |
| Shared record-query cache survived sign-out and sign-in | Another account could briefly see the previous account's cached records under the same query keys | AuthProvider cancels queries and clears the cache on local sign-out and before session establishment. A regression test seeds a private task and verifies the next session cannot read it. |
| Remote logout delayed local sign-out | The app stayed signed in while waiting for the auth server | Local state now clears before the remote logout request. Tested with a deliberately unresolved remote request. |
| Background session validation could finish after sign-out | A late response could restore a signed-out principal | Validation is aborted on identity changes, and responses check cancellation before writing tokens or principals. Regression test resolves the old request after logout. |
| Rejected expired refresh token left a cached principal | UI could keep presenting a login that could no longer refresh | Confirmed 400/401/403 refresh rejections clear authentication; transient failures preserve it. Both cases have regression tests. |
| Account changes in another tab left this tab's state stale | One tab could retain an obsolete identity and query cache | Session-storage events cancel reads, clear cached records, and reload the provider tree. This behavior is implemented but was not exercised by signing the real user out. |
| Offline queue applied actions twice | One capture could become two queued writes; one retry could count as two attempts | Removed the second effect-driven application of actions. Offline status copy now explicitly says automatic synchronization is unavailable. Tests verify unique enqueue and exactly one attempt increment across rerenders. |
| Service worker replaced HTTP failures with an offline page | Online 404/500/503 responses were disguised as connectivity trouble | Offline fallback now applies only to a failed network request. Tests preserve each HTTP error and still verify the real offline fallback. Cache version bumped. |
| GitHub workflows had wrong paths and invalid service setup | Checks could fail before inspecting the app, or claim database coverage without testing it | Fixed hub paths, pip cache input, empty services mapping, writable Docker database paths, and missing Docker test settings. Replaced the Supabase CLI service-container assumption with an actual Postgres migration check using an explicit scratch DSN. Removed the placeholder preview-deploy success. Added web typecheck, tests, build, and dependency-advisory checks. Remote frontend checks, backend tests, and the Docker build passed. Backend lint still fails; the scratch migration job exposed the driver mismatch described below. |

## Additional backend and UI findings

| Finding | Fix |
| --- | --- |
| Integration routes accepted anonymous requests and arbitrary external entity/account IDs | Every integration route now requires a signed-in profile. Mutations return a clear 503 until account-owned connections exist; shared server credentials are never invoked. Tests cover all eight routes, anonymous access, and unsupported mutations. |
| Connector stubs manufactured connected states, completed syncs, and Oura health record counts | Removed the invented results. Unimplemented connectors return unavailable and cannot report a successful import. Integration widgets return empty connections and unknown progress. |
| Settings advertised two-way provider sync, working reading preferences, and a sample widget marketplace | Replaced them with explicit unavailable states. Removed unfinished projects, habits, reading, and automation from main navigation. |
| Voice actions had no connected execution path; quick-note action opened chat | Removed the disconnected voice launcher and its privacy/AI claims. The voice route offers typed capture and chat instead. Quick note opens Capture. |
| Privacy screens promised unstored incognito chats and browser permission grant/revoke controls | Removed unsupported chat controls; the API rejects attempts to enable them. “Memory paused” now explains that chat history still saves. Permissions display real browser statuses and direct users to browser site controls. Load/save failures produce errors instead of indefinite loading or uncaught rejections. |
| Privacy updates could overwrite another device’s separate switch during a retry | Merge privacy keys against the latest settings within the existing optimistic-concurrency loop. A regression test injects a conflicting update and verifies both switches survive. |
| Dashboard layout titles and queued payloads shared a browser-wide key | Scope new layout and queue storage by profile ID. Existing unowned legacy keys are retained but not adopted by signed-in accounts, preventing accidental disclosure or replay. A two-account test checks workspace-title isolation. |
| Public previews included a fictitious person, tasks, streaks, reflection, and chat | Replaced the homepage and dormant landing preview records with empty states. Removed sample progress/health defaults from production settings code. Test fixtures remain test data and are not used to populate account screens. |
| Dependency advisories included critical Next.js and Vitest issues | Installed Next.js 15.5.27, Vitest 4.1.11, React plugin 5.2.0, and PostCSS 8.5.28 with a locked transitive override. The final npm audit reports zero known vulnerabilities. Migrated Vitest’s config to ESM and verified the lockfile with npm ci dry-run. |
| Security settings fabricated MacBook/iPhone sessions and locations, with simulated revocation | Removed all invented devices, login times, locations, and revoke actions. The page now explains which account controls are unavailable and links to real current-session sign-out. |
| A second connected-services page simulated a connection and “just now” sync entirely in local state | Replaced that screen with an explicit unavailable state. Notification delivery controls are unavailable rather than accepting preferences for alerts the app never sends. |
| Theme opacity modifiers were discarded, making selected navigation text the same color as its background | Corrected theme color generation for translucent utilities, with a regression test against the actual Tailwind compiler. This covers navigation, badges, borders, and controls. Reduced dashboard header spacing and made “Suggest layout” actually open its editor. |

| Fresh Postgres migrations selected an undeclared database driver | Normalize bare Postgres DSNs to the declared psycopg2 driver while preserving explicit drivers and encoded credentials. Four tests verify driver loading and URL handling. The remote check now loads the declared driver. Its next failure was missing Supabase roles in the plain Postgres scratch database; CI now creates equivalent NOLOGIN roles before testing migrations. The remote scratch database now passes the complete migration chain and the no-drift schema check. |

| A legacy morning brief exposed internal developer wording and unverified health claims | Redirect it to the authenticated dashboard, which derives its briefing from actual account records. |

## Verification

- Backend full suite: **368 passed**, including the conflict/retry regression.
- Frontend full suite: **1,260 passed across 236 files**. Final production build passed compilation, type validation, and page generation.
- Frontend typecheck: passed.
- Live dashboard: navigation contrast verified, real empty records shown, and no horizontal overflow or card overlap at desktop and 390px phone widths. Security settings show unavailable controls without fabricated devices.
- npm audit: **0 known vulnerabilities** across production and development dependencies.
- No real user accounts were created or deleted for this review. Existing legal edits were preserved separately.

## Remaining launch checks

1. **Account emails and recovery.** Verify delivery of signup confirmation and password-reset emails from the intended Orovi sender, and complete those flows with a real inbox. A Supabase-backed login does not itself establish Orovi-branded email delivery. The session did not include verified SMTP credentials or an Auth-configuration connector.
2. **Live AI.** Verify a real provider request, streaming cancellation, unavailable-provider errors, and the privacy modes in the deployed environment. Passing tests with injected providers does not prove that the production provider key or service is healthy.
3. **Data recovery.** Verify a database backup and restoration into an isolated environment. Export availability does not establish disaster recovery.
4. **Existing code-quality gates.** Source checks still report 107 frontend lint errors, 110 backend source lint errors (133 including tests), and 115 backend typing errors. Many lint findings concern formatting and unused code; they are still real failing gates. This patch retains strict checks and does not claim green CI.
5. **Authentication hardening.** Supabase’s security advisor reports leaked-password protection disabled. Tokens remain in browser localStorage, and hub bearer tokens have a 30-day lifetime. Cache isolation and local sign-out do not establish server-side revocation of previously issued tokens. Verify an HttpOnly-session/revocation design before a broader launch. See [Supabase’s password guidance](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).
6. **Unavailable features.** External integrations, reading, voice execution, marketplace installation, and automatic offline synchronization are not shipped. They now say so; they should not be marketed as working features.

## Would people use it?

My product judgment is that the realistic daily planner is the best reason to try Orovi: it connects a task’s estimated effort to time actually available and asks the user to review the result. That is a hypothesis, not measured demand. The app will need to earn trust by making capture quick, saving predictably, and keeping unfinished features out of the way.

Run a small usability round with intended users who already struggle with overloaded task lists. Ask them to organize their own next day, capture something they want to remember, and return to a saved item without telling them where to click. Record task completion, confusing labels, and lost or duplicated saves. Then check whether they voluntarily return during the following week. [NN/g’s guidance](https://www.nngroup.com/articles/task-scenarios-usability-testing/) supports realistic, actionable tasks without interface clues; its [success-rate article](https://www.nngroup.com/articles/success-rate-the-simplest-usability-metric/) distinguishes useful small qualitative tests from statistically precise metrics. Five sessions can uncover usability problems; they cannot prove retention or product-market fit.

## Live database check

A read-only catalog query confirmed RLS is enabled on all **48 public tables** in project `mhyozrmfuvpefdfpiwhp`. The advisor also reports 47 tables with no policies. In the current backend-mediated design, those tables deny browser-role row access; adding broad policies simply to dismiss the informational warnings would expand access. This check does not establish that every privileged backend query enforces ownership. See [Supabase's explanation of grants and RLS](https://supabase.com/docs/guides/api/securing-your-api) and the [no-policy advisor guidance](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy).
