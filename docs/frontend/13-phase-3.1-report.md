# 13 — Phase 3.1 Productivity Workspace Report

*Tasks, Projects & Goals — Architecture & Implementation*

---

## 1. Productivity Workspace Summary

### Objective

Build Orovi's Productivity Workspace so users can manage their work with
speed, clarity, and confidence. The workspace covers Tasks, Projects, and Goals.

### What was built

- **Tasks workspace (full CRUD)**
  - `/tasks` — task list
  - `/tasks/new` — create task
  - `/tasks/[id]` — view and edit task
  - Shared components: `TaskList`, `TaskListItem`, `TaskForm`, `TaskStatusBadge`, `TaskPriorityBadge`

- **Projects workspace (reserved route / placeholder)**
  - `/projects` — designed empty state noting the missing backend API

- **Goals workspace (reserved route / placeholder)**
  - `/goals` — designed empty state noting the missing backend API

### What was intentionally deferred

Projects and Goals backend endpoints do not exist. The frontend does not mock
business logic; instead, it reserves the routes and documents the backend gap
in `docs/frontend/05-backend-feedback.md` (B-15, B-16).

---

## 2. UX Review

### Task workflows

| Workflow | Path | Interaction |
| --- | --- | --- |
| View task list | `/tasks` | Lists every task; click any row for detail. |
| Create task | `/tasks/new` | Form with title, description, priority, status, deadline, estimate. |
| Edit task | `/tasks/[id]` | Inline form pre-filled with task data. |
| Delete task | `/tasks/[id]` | Confirmation dialog, then redirect to list. |

### Information hierarchy

- Page header (title + action) at the top.
- Task list is the primary surface.
- Detail page shows overview card first, edit form second.

### Empty and error states

- Empty task list → `EmptyState` with "Add task" CTA.
- Loading → `SkeletonList` inside a card.
- Error → `WidgetError` with retry.
- Missing Projects/Goals API → `EmptyState` explaining the dependency.

### Cognitive load

- Each page has one clear job.
- Form fields are grouped logically.
- Status and priority use color-coded badges consistently.
- No decorative charts or unnecessary complexity.

---

## 3. Performance Review

| Concern | Before | After |
| --- | --- | --- |
| Task list re-renders | No memoization | Task list items are pure; list data is stable from React Query |
| API calls | Only `listTasks` existed | Full CRUD with cache invalidation |
| Bundle | N/A | No new heavy dependencies; toast and form use existing primitives |
| Loading | None | Loading, empty, and error states for every data surface |

### Optimizations

- `TaskListItem` is a pure component receiving a stable `task` object.
- `useTasks` / `useTask` share cache keys via `queryKeys`.
- Mutations invalidate the list and detail keys on success.

### Recommendations

- B-17: Add server-side filtering/sorting/pagination to `GET /api/v1/tasks/`.
- B-11: Add a dashboard briefing endpoint to reduce parallel requests.

---

## 4. Accessibility Review

| Item | Status |
| --- | --- |
| Keyboard navigation | ✅ All form controls and buttons are focusable. |
| Semantic HTML | ✅ `<form>`, `<ul>`/`<li>`, `<label>` used correctly. |
| Touch targets | ✅ Task rows use `min-h-[44px]`; buttons meet ≥ 44 dp. |
| Screen reader | ✅ Task list items have descriptive `aria-label`. |
| Reduced motion | ✅ Uses design-system tokens and global reduced-motion utility. |
| Contrast | ✅ All colors flow through design-system tokens. |

### Remaining

- Automated axe-core testing once dependencies are installed.
- Real screen-reader walkthrough on the Lenovo tablet.

---

## 5. Refactoring Summary

### New shared task components (route-local)

- `task-list.tsx` — list surface with loading/empty/error.
- `task-list-item.tsx` — clickable row with badges and metadata.
- `task-form.tsx` — controlled create/edit form.
- `task-status-badge.tsx` — status badge.
- `task-priority-badge.tsx` — priority badge.

### API layer

- `web/lib/api/tasks.ts` expanded from `listTasks` only to full CRUD.
- Added strict `TaskPriority` / `TaskStatus` Zod enums.
- Added `TaskCreateInput` / `TaskUpdateInput` types.

### Hooks

- `web/hooks/use-tasks.ts` provides query and mutation hooks.
- Cache invalidation wired for list and detail.

### Navigation

- Added Projects and Goals to primary nav.

---

## 6. Backend Feedback Update

New items in `docs/frontend/05-backend-feedback.md`:

| ID | Feedback | Impact |
| --- | --- | --- |
| B-15 | Projects API is not defined | Blocker for Projects workspace |
| B-16 | Goals API is not defined | Blocker for Goals workspace |
| B-17 | Task list endpoint lacks filtering/sorting/pagination | Medium |

Existing items still relevant:

| ID | Feedback | Impact |
| --- | --- | --- |
| B-11 | Dashboard briefing endpoint | Medium |
| B-12 | Stabilize `/health` schema | Low |
| B-13 | `word_count` on `JournalEntryOut` | Low |
| B-14 | Server-side priority/deadline sort | Medium |

---

## 7. Documentation Update Summary

- `docs/frontend/05-backend-feedback.md` — added B-15, B-16, B-17.
- `docs/frontend/06-changelog.md` — Phase 3.1 entry.
- `docs/frontend/13-phase-3.1-report.md` — this report.
- `docs/frontend/README.md` — added Phase 3.1 report to the index.

---

## 8. Technical Debt Report

| ID | Description | Impact | Recommended resolution | Effort |
| --- | --- | --- | --- | --- |
| TD-TASKS-01 | No server-side filtering/sorting | Medium | Implement B-17 | Medium |
| TD-TASKS-02 | No optimistic updates | Low | Add `optimisticUpdate` to `useUpdateTask` / `useDeleteTask` | Low |
| TD-TASKS-03 | No batch operations | Low | Add bulk action support when backend supports it | Medium |
| TD-TASKS-04 | No project/goal links | Medium | Build after B-15/B-16 land | Medium |
| TD-TASKS-05 | `window.confirm` for delete | Low | Replaced with accessible Radix `<Dialog>` confirmation in `/tasks/[id]` | Fixed |
| TD-TASKS-06 | `WidgetError` lived in dashboard feature folder | Low | Moved to `@/components/ui/widget-error` | Fixed |
| TD-TASKS-07 | `deleteTask` used `z.void()` which rejects `null` | Medium | Changed to `z.any()` for 204 No Content | Fixed |

---

## 9. Phase 3.1 Completion Report

### Work completed

- Full Tasks CRUD workspace implemented.
- Projects and Goals routes reserved with placeholder pages.
- Task API layer expanded to support CRUD.
- TanStack Query hooks created with cache invalidation.
- Navigation updated.
- Tests added for task components.
- Documentation and backend feedback updated.

### Components added

- `web/app/(app)/tasks/page.tsx`
- `web/app/(app)/tasks/new/page.tsx`
- `web/app/(app)/tasks/[id]/page.tsx`
- `web/app/(app)/tasks/components/task-list.tsx`
- `web/app/(app)/tasks/components/task-list-item.tsx`
- `web/app/(app)/tasks/components/task-form.tsx`
- `web/app/(app)/tasks/components/task-status-badge.tsx`
- `web/app/(app)/tasks/components/task-priority-badge.tsx`
- `web/app/(app)/projects/page.tsx`
- `web/app/(app)/goals/page.tsx`
- `web/hooks/use-tasks.ts`
- `web/tests/app/tasks/components/*.test.tsx`

### Components refactored

- `web/lib/api/tasks.ts` — expanded from read-only to full CRUD.
- `web/config/navigation.ts` — added Projects and Goals.

### Bugs fixed

- N/A (new feature phase).

### UX improvements

- Clear task list with clickable rows.
- Consistent status/priority badges across dashboard and workspace.
- Form grouping reduces cognitive load.
- Placeholder pages avoid 404s and set user expectations.

### Performance improvements

- Stable React Query cache keys.
- Mutation invalidation keeps list and detail in sync.
- No new heavy dependencies.

### Accessibility improvements

- Descriptive `aria-label` on task rows.
- Semantic form controls with labels.
- Touch targets meet 44 dp minimum.

### Documentation updates

- `docs/frontend/05-backend-feedback.md`
- `docs/frontend/06-changelog.md`
- `docs/frontend/13-phase-3.1-report.md`
- `docs/frontend/README.md`

### Backend recommendations

- B-15: Define Projects API.
- B-16: Define Goals API.
- B-17: Add filtering/sorting/pagination to task list.
- B-11: Dashboard briefing endpoint.
- B-14: Server-side priority/deadline sort.

### Remaining risks

1. `npm`/`node` not installed; standard validation commands must be run from `web/`.
2. Projects and Goals are placeholders until backend endpoints exist.
3. No optimistic updates or batch actions yet.

### Readiness for Phase 3.2

Phase 3.2 can begin after:

1. Running `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` from `web/`.
2. Triage and implementation of B-15 and B-16 (or decision to keep placeholders).
3. Consideration of B-17 for server-side task list filtering/sorting.

---

## Validation checklist

Run from `web/` after `npm install`:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

### Validation status

`node` and `npm` are not installed in this environment, so the standard
validation commands could not be executed. Static checks (no TODO/FIXME,
no stray `console.*`, no `React.FC`, imports cleaned) were performed.

Run the four commands above from `web/` on a Node-enabled workstation
before declaring Phase 3.1 complete.
