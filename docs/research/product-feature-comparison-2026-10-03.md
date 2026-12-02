# Orovi feature comparison — October 3, 2026

Orovi has a broad personal-productivity foundation, but several features existed only as data fields or unused UI helpers. The first implementation pass makes task checklists usable, exposes named task views, and adds calendar-file export. It also repairs task dates and clearing optional fields.

This comparison uses five established apps with overlapping workflows: Todoist, TickTick, Sunsama, Motion, and Notion. They are useful comparators, not a verified ranking by users or revenue. Competitor observations come from official product documentation; Orovi observations come from the current repository. Existing legal-file changes in the checkout are outside this work. This pass does not establish that every existing Orovi feature works in production.

| Workflow | Competitor evidence | Orovi before this pass | Result / remaining work |
| --- | --- | --- | --- |
| Break tasks into steps | Todoist documents subtasks; Notion documents sub-items and dependencies | Subtask storage and initial API creation existed, but the task detail editor had no checklist controls | Implemented adding, completing, reopening, and removing steps; task progress derives from steps, with explicit parent completion |
| Choose a useful task view | Todoist documents filters | Search/status/priority filters were available; named views were implemented as helpers but absent from the main task list | Exposed Today, This week, High impact, Quick wins, Needs planning, Deep work, Needs review, and Recently added |
| Reliable task dates | Todoist supports dates/times | UTC strings were sliced into a local-time editor; updates ignored null values; completion did not stamp completed_at | Fixed local deadline editing, clearing optional fields, completion timestamps, and actual creation-time sorting |
| Use another calendar | Motion documents connected-calendar scheduling; Sunsama documents timeboxing to a calendar | Calendar rows are local; frontend adapter explicitly says provider integration is absent | Added .ics export and user-triggered Google/Microsoft read-only imports; live providers require credentials and real-account testing |
| Recurring tasks | Todoist documents recurring dates | A recurrence field exists, but TaskService does not generate another occurrence on completion; new-task UI hardcodes none | Implemented daily/weekly/monthly next occurrences on completion, atomic duplicate protection, original monthly day, and timezone/DST rules; hosted migration still required |
| Automatic rescheduling | Motion documents automatic scheduling by availability, priority, and deadline | Orovi has an adaptive planner and calendar intelligence components | Existing capability requires further end-to-end review before claiming parity; external calendar availability is unavailable |
| Guided daily/weekly reviews | Sunsama documents planning and weekly review | Orovi has journal entries, analytics, and weekly report derivation | Implemented a guided weekly review with real task/journal summaries, saved reflections, and next priority |
| Habits and focus timer | TickTick documents habits and Pomodoro | Habits and focus routes/services already exist | Avoid duplicate features; audit save, timer recovery, and history separately |
| Project dependencies | Notion documents sub-items and dependencies | Dependency storage exists; this pass does not implement a user-facing dependency workflow | Implemented dependency editing, cycle/ownership checks, blocked completion, and actionable focus filtering |

The implementation uses Orovi's existing primary storage abstraction and authenticated task API. Subtask operations verify both the parent owner and the child's parent ID, including delete operations. Steps do not silently complete a parent task. Completed or archived parents keep their existing overall progress.

Calendar export uses UTC for timed events, date values for all-day events, stable event identifiers, escaped text, CRLF separators, and folding by UTF-8 byte length. It includes the loaded events, descriptions, and locations and downloads locally. It does not export attendees as invitations or imply recurring-series support.

The second implementation pass adds these workflows plus Google/Apple signup support and simple onboarding. Provider credentials are not configured, so live social sign-in and calendar access remain unavailable. See [setup and release checks](productivity-and-auth-setup.md) for configuration and verification limits.

## Official sources

- [Todoist feature documentation](https://www.todoist.com/help/todoist/features)
- [Todoist filters](https://www.todoist.com/help/todoist/features/introduction-to-filters-V98wIH)
- [TickTick features](https://www.ticktick.com/features)
- [Sunsama timeboxing](https://www.sunsama.com/features/timeboxing)
- [Sunsama guided weekly review](https://roadmap.sunsama.com/changelog/weekly-review-20)
- [Motion auto-scheduling](https://www.usemotion.com/help/time-management/auto-scheduling)
- [Motion agenda and connected calendars](https://help.usemotion.com/motions-agenda-view)
- [Notion sub-items and dependencies](https://www.notion.com/en-gb/help/tasks-and-dependencies)
- [iCalendar format, RFC 5545](https://www.rfc-editor.org/rfc/rfc5545)
