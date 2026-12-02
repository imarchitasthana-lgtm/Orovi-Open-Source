# Complaint-driven improvements

Implemented against the public evidence in `10-public-demand-evidence-2026-09-30.md`, while keeping Orovi a broad life manager. These changes add no AI automation.

| Complaint | Implemented response | Practical limit |
| --- | --- | --- |
| Capturing a thought takes too many steps | Visible Capture entry, phone center action, browser keyboard shortcut, explicit task/note/journal destinations | Shortcut works within the open website, not across the operating system |
| Too much setup before useful work | Getting-started guide and everyday navigation; breadth remains available under More | Does not replace observed onboarding research |
| Notes and tasks scattered across apps | Real notes list/editor; global search now includes notes, projects, calendar and reading | Search runs over the account's existing records; external apps are not indexed |
| Unclear saves and lost work | Confirmed capture saves, owner-scoped tab draft recovery, note revision conflict handling | Capture drafts last within the browser session; notes are not a full offline editor |
| Difficult migration | Previewed CSV, text and Orovi JSON task import; partial failures stop without replaying uncertain writes | 100 tasks per batch, 1 MB files, titles/descriptions only; dates and recurrence are excluded |
| Data lock-in and misleading exports | Real JSON downloads include owned calendar and child records; old snapshots are excluded from new exports | Attachment metadata is exported, file bytes are not bundled |
| Phone navigation friction | Single bottom bar; capture and global search accessible on phone | Native widgets and background reminders remain outstanding |

## Verification

The earlier complete runs passed 1,203 frontend tests and 344 backend tests. After completing the rebase and adding the import/deletion regressions, 44 focused frontend tests and 15 backend integration tests passed. Type checking and the production build passed. Browser checks passed on desktop and phone for Capture, Notes, the note editor, Getting started, task import and export; Capture restored a tab draft and phone search returned a note. These checks use simulated account data with service workers blocked and CSP bypassed to accommodate local API origins. They do not certify production CSP, offline behavior or deployed service reliability.

## Public signup status — October 1, 2026

The Vercel project is `orovi-beta` with repository root directory `web`. Production Auth configuration was updated to the active project's public URL and publishable key. Public Auth settings confirm email authentication and signup are enabled, with email confirmation required. No real user's email was submitted as a test.

Full public workspace access remains blocked by a backend deployment: `api.orovilife.com` did not resolve during this check, and the Vercel environment has no configured hub URL or rewrite destination. Hosted SMTP delivery and the confirmation callback allowlist still require verification. Enabling Auth alone does not establish usable workspace access.

Pricing complaints, native widgets, background reminders, an independent security audit, live cross-device conflict/reliability checks, and full-fidelity imports are not represented as solved by this patch.
