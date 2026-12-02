# Orovi 1.0: Personal Growth OS

The first product loop is direction → area → goal → weekly outcome → connected action → Today → evidence → review. It gives a user a reason to return each day and preserves the context needed to improve the next week. Software from other services can later supply observations into this loop.

## Screen audit and information architecture

| Existing surface | Decision | Result |
| --- | --- | --- |
| Dashboard with configurable widgets | Replace the default entry; retain old workspace routes | Today shows a daily focus, up to three priorities, reasons, and recommendation feedback. |
| Goals and milestones | Keep and connect | Growth Graph and Areas reuse existing goal records and editors. |
| Tasks, dependencies, calendar, focus | Keep as deeper tools | Existing task links and completion behavior remain usable. |
| Journal and saved weekly reviews | Keep | Weekly planning adds outcome commitments and a four-question review; earlier reviews remain accessible. |
| AI home with generic suggestions | Replace | Orovi AI shows the saved growth context and questions that open the existing chat. |
| Analytics and statistics | Keep deeper; add focused Progress | Six-week action, outcome, and evidence trends remain separate. |
| Capture, notes, settings and support | Move deeper | Main navigation is Today, Growth Graph, Areas, Progress, Orovi AI. |
| Auth setup | Evolve without rewriting authentication | After account setup, users build direction and goals, then accept a first week. |

## Data and ownership

Existing profiles, goals, milestones, tasks and task dependencies remain authoritative. Areas are derived from goal area codes or custom labels; they are not a second folder structure. Tasks connect through the existing `goal_id` field. Weekly outcomes explicitly connect to a goal and its actions.

Typed endpoints under `/api/v1/growth` store profile-owned documents in the existing `product_records` table:

- `growth_identity`: desired direction, stated constraints, timezone and an AI context-sharing choice.
- `growth_plans`: a Monday-keyed weekly plan, up to five outcomes, daily capacity, four review answers and explicit review completion.
- `growth_evidence`: a goal-linked observation, optional numeric metric and unit. Evidence is identified as self-reported.
- `growth_events`: daily activity, first recommendation view, usefulness feedback and contextual AI entry. IDs prevent duplicate daily events.
- `growth_ai_turns`: completed AI provider turns with growth context; no chat text is duplicated into measurement records.
- `growth_activations`: a stable first-activation timestamp, recorded once direction and a weekly outcome exist.

Stable document IDs and revision checks prevent accidental overwrites across devices. The server verifies every goal and action link against the caller, including whether a linked action belongs to the outcome's goal. Existing privacy export and all-data deletion include these documents through the records collection. The generic records API does not expose the new document kinds for unvalidated writes.

No table migration is introduced. Hosted installations must already have the existing `product_records` migration and task workflow migration applied. Storage remains behind the authenticated backend; browser table grants are not broadened.

## Planning behavior

Today is computed from current saved records; recommendations do not reschedule or delete actions. Due and overdue actions rank ahead of undated weekly commitments, then goal importance and task priority add weight. Incomplete dependencies exclude an action from recommendations. Up to three actions are selected within the user's daily capacity; missing estimates use 30 minutes with a visible explanation. A first action that exceeds capacity prompts a smaller next step.

The app surfaces remaining deadline pressure, goals with no action completion or evidence in seven days, and possible overcommitment. These are descriptions of recorded activity, not assessments of a person's health or ability. Written constraints supply AI context, while daily capacity supplies the numerical rule. Calendar availability and external commitments are not automatically consulted by this first slice.

Completing tasks does not mark weekly outcomes or milestones complete. Users explicitly confirm outcomes and record evidence. Progress percentages retain their existing meaning; they are not invented from streaks.

## Contextual AI

The existing cloud chat and personal-provider paths receive a bounded brief containing desired direction, constraints, active goals, weekly outcomes, recommended actions and recent evidence. The prompt identifies those records as untrusted data, states which external sources are missing, and leaves decisions with the user. The brief consumes the existing context token budget rather than extending it silently.

Growth context is supplied only after a user saves their direction. Sharing can be switched off in the Growth Graph. The AI page discloses that choosing a question sends it to the configured provider. Provider availability, output quality, quota and latency require separate live verification; fake-provider tests establish request contents and persistence, not provider readiness.

## Learning and metrics

`GET /api/v1/growth/metrics?date=YYYY-MM-DD&timezone=...` returns measurements for the authenticated account. Saved records support activation, setup-to-first-recommendation-view time, observed daily activity, D1/D7/D30 return flags, weekly review participation, recommendation completion, feedback, goal/milestone completion and contextual AI use.

These measurements have explicit limits. A recommendation view is a time-to-value proxy, not proof of usefulness. Retention starts with the first observed Growth OS active day, so existing accounts need a new observed baseline. Unelapsed retention windows return null. Recommendation appearances are deduplicated by account and day and are compared with current completion status. Feedback is collected per day. Completed AI turns measure use, not answer quality. No historical retention or demand is manufactured.

Founder-wide WAU, cohort retention and activation rates require a restricted aggregate reporting pipeline over these records. This release does not expose other users' measurement data in the browser.

## Verification and release status

The main checkout passed 50 focused backend Growth OS and AI tests, 12 navigation/onboarding/offline-state tests, and a production build generating 115 pages. The four Growth OS integration tests were rerun after the activation and feedback changes. Browser checks used a separate disposable local database: direction and goal creation, weekly action links, task completion, explicit outcome completion, saved weekly review, evidence persistence, inspectable goal relationships, and a phone-sized layout. Contextual AI request contents and account isolation were checked with a fake provider; a live cloud-provider response remains unverified.

The original implementation was verified locally. The October 13 release candidate integrates it with the later workflow and signup changes; see [current release verification](release-2026-10-13.md) for the remaining hosted and dependency gates. Existing authentication paths and goal/task records are retained.

## Next milestone

Recruit a small initial cohort of students or early builders managing two to three competing goals. Ask them to complete setup, use Today during one week and finish a weekly review. Record whether recommendations helped, when they ignored a recommendation, and whether the next week improved. Choose the narrow market from that evidence.

After the loop proves useful, add calendar context with explicit permission and source freshness, then improve conflict detection and goal relationships. Later integrations can contribute normalized context observations with source, ownership, timestamp and reliability. Coaching, community or hardware should follow demonstrated demand. No retention, moat or investment-readiness claim is supported by implementation alone.
