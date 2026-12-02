# Phase 4.2 — Journal Editor, Writing Experience & Autosave Integration

## Summary

This phase transformed the Journal Workspace into a focused, premium writing environment. The editor now supports Markdown formatting, keyboard shortcuts, a read-only preview, distraction-free focus mode, and an autosave experience that always reflects the backend truth.

## Features completed

- **Markdown editor**
  - Dependency-free `renderMarkdown` parser supporting headings, bold, italic, inline/code blocks, lists, checklists, blockquotes, horizontal rules, and links.
  - `<MarkdownPreview>` for read-only preview.
  - `<JournalToolbar>` with formatting actions and Focus/Preview toggles.
  - `useMarkdownShortcuts` hook for `Ctrl/Cmd` keyboard workflows.

- **Writing surface refactor**
  - Uncontrolled `<Textarea>` with a ref to keep typing responsive for long entries.
  - 800 ms debounced autosave that reads the textarea value directly.
  - Save status machine: `idle → saving → saved / offline / conflict / error`.
  - `beforeunload` guard when there are unsaved changes.
  - Focus mode: full-screen, centered, minimal chrome, escapable with `Esc`.
  - Preview mode: switch between editor and rendered Markdown.

- **Performance**
  - Display content, word count, and reading time throttled to 200 ms.
  - No React re-renders of the app chrome on every keystroke.
  - No new heavy editor dependency was added.

## UX improvements

- Formatting toolbar is compact and includes keyboard-hint `aria-label`s.
- Focus mode removes the sidebar and topbar completely with a smooth transition.
- Preview mode lets users verify their Markdown without leaving the workspace.
- Conflict and error states now offer explicit reload/retry links.
- Save status is shown only when relevant, preventing stray separators when the entry is idle.

## Accessibility review

- All toolbar icon-only buttons have descriptive `aria-label`s.
- Save status updates use `aria-live="polite"` / `assertive` appropriately.
- Focus mode overlay uses `role="dialog"` and `aria-modal="true"`.
- The textarea keeps its `aria-label="Journal entry content"`.
- Keyboard shortcuts mirror familiar OS conventions (`Cmd+B` bold, etc.).
- Reduced-motion preferences are honored by global CSS utilities.

## Components refactored / created

- Created `web/lib/utils/markdown.ts`.
- Created `web/app/(app)/journal/components/markdown-preview.tsx`.
- Created `web/app/(app)/journal/components/journal-toolbar.tsx`.
- Created `web/hooks/use-markdown-shortcuts.ts`.
- Refactored `web/app/(app)/journal/components/journal-writing-surface.tsx` with Markdown, focus mode, preview mode, and uncontrolled autosave.

## Tests added

- `web/tests/lib/utils/markdown.test.ts`
- `web/tests/app/journal/components/journal-writing-surface.test.tsx` (updated)

## Documentation updates

- `docs/frontend/04-components.md` — added Journal Toolbar, Preview, and Shortcuts.
- `docs/frontend/05-backend-feedback.md` — added B-22 (attachment upload).
- `docs/frontend/06-changelog.md` — Phase 4.2 entry.
- `docs/frontend/README.md` — linked to this report.
- `docs/frontend/15-phase-4.2-report.md` — this file.

## Backend recommendations

| ID | Recommendation | Priority |
|---|---|---|
| B-18 | Add stable `word_count` to `JournalEntryOut` | Blocker |
| B-19 | Add cursor pagination to `/journal/recent` | High |
| B-20 | Validate `year`/`month` on `/journal/calendar` | Medium |
| B-21 | Return structured snippet tokens alongside raw string | Medium |
| B-22 | Design `POST /api/v1/journal/attachments` for future attachments | Low |

## Validation

- Static validation passed: no `TODO/FIXME/HACK/XXX`, no stray `console.*`, no `React.FC`, no direct `sonner` imports, and no `iconLabel` misuse in the journal editor.
- Code review completed on the journal-writing-surface, toolbar, markdown renderer, shortcuts hook, and tests; final nits were addressed.
- `node`/`npm` are not installed in this environment, so `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` must still be run from `web/` after `npm install` to finish the certification.

## Remaining risks

- `node`/`npm` are not installed in this environment, so the standard web validation commands could not be executed here. Run them from `web/` after `npm install`.
- `renderMarkdown` is a lightweight parser; it intentionally does not cover every Markdown edge case. If the backend later stores more complex Markdown, consider adopting `marked` or a similar library.
- Focus mode is a single overlay; a future iteration could also hide the browser chrome via the PWA display mode.

## Readiness for Phase 4.3

Phase 4.2 is functionally complete. After running the standard validation commands and triaging any issues, the Journal Editor is ready for Phase 4.3 (editor collaboration, advanced AI-assisted writing, or export/print features).
