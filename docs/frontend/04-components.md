# 04 — Components

The full design-system inventory. Each entry lists the import path (`@/components/ui/...`), the variant matrix, and the a11y note that matters most.

## Forms

### Button

`import { Button } from "@/components/ui/button"`

| Variant | When |
| --- | --- |
| `default` | Primary CTA (Save, Continue). |
| `secondary` | Adjacent secondary action (Cancel). |
| `outline` | Low-emphasis secondary (filters, toggles in dense UI). |
| `ghost` | Toolbar / icon-row actions (kebab, refresh). |
| `destructive` | Irreversible (Delete task, Archive memory). |
| `link` | Inline contextual link (Learn more). |

Sizes: `sm | default | lg | icon`. The `icon` size requires an `iconLabel`; a dev-mode console warning fires if it is missing.

Loading: pass `loading` to inject the `<Loader2>` spinner and disable interaction; the button sets `aria-busy="true"` so screen readers announce the busy state.

### Icon Button

Icon buttons are **not** a separate primitive. Use `<Button size="icon" variant="ghost" iconLabel="...">`.

### Input / Textarea / Label

- `Input` is a forwardRef HTML `<input>` with a 44 dp height (touch tablet target).
- `Textarea` is a forwardRef HTML `<textarea>` with a `min-h-[88px]` floor.
- `Label` is Radix-backed. Use `htmlFor` + `id` pair or Radix's `control` prop; never an unclickable label.
- `SearchInput` is an `Input` with a leading search icon and optional clear button.

### Checkbox / Switch / RadioGroup

All Radix-backed. `<Checkbox>` supports `indeterminate` (the "all selected partially" case), `<Switch>` is a binary on/off, `<RadioGroup>` is exclusive selection inside a group.

### Select / Combobox / Slider / Field / Form

- `<Select>` is a Radix-backed select for richer affordances than `<select>`. Use the native version only when the form is generic and the OS locale picker is genuinely better than ours.
- `<Combobox>` is a searchable single-select for 15+ items where `<Select>` becomes unwieldy. Built on `cmdk` inside a Radix Popover.
- `<Slider>` is a Radix-backed single-thumb range. Multi-thumb variants are deferred.
- `<Field>` is a label / description / error slot. Pair with `<Label>` if you need the visual identity of a Radix label.
- `<Form>` is the foundation scaffold (no `react-hook-form` yet). Phase 1.4 will wire it with the typed resolver.

## Surfaces

### Card family

`<Card> | <CardHeader> | <CardTitle> | <CardDescription> | <CardAction> | <CardContent> | <CardFooter>` — composition over configuration. Set `variant="panel-elevated"` on a Card to inherit the modal shadow.

### Dialog / Sheet / Drawer

- `<Dialog>` is the standard modal.
- `<Sheet>` is `<Dialog>` with a side-slide animation. Use it for task-editor side panels.
- `<Drawer>` is a convenience re-export of `<Sheet>` configured for bottom-sheet behavior on phones/tablets.

### Popover / DropdownMenu / ContextMenu / Tooltip

- `<Popover>` stays open while you read it.
- `<DropdownMenu>` is a menu of actions.
- `<ContextMenu>` is a right-click / long-press menu. Use sparingly; tablet-first interfaces prefer explicit buttons.
- `<Tooltip>` dismisses on hover/focus loss.

### Tabs / Accordion

- `<Tabs>` has two list variants: `bar` (left-aligned underline) and `pill` (rounded full background).
- `<Accordion>` is a vertical stack of collapsible panels for dense settings or FAQ sections.

## Command Palette

### Command

`import { Command, CommandDialog, CommandInput, CommandList, CommandGroup, CommandItem, CommandEmpty, CommandSeparator } from "@/components/ui/command"`

Built on `cmdk` and the existing `<Dialog>` primitive. Use `CommandDialog` when you need a modal command palette; it accepts an optional `title` prop (defaults to "Command palette") for the accessible dialog title.

```tsx
<CommandDialog title="Jump to…">
  <CommandInput placeholder="Search…" />
  <CommandList>
    <CommandEmpty>No results</CommandEmpty>
    <CommandGroup heading="Pages">
      <CommandItem>Dashboard</CommandItem>
    </CommandGroup>
  </CommandList>
</CommandDialog>
```

## Feedback

### Skeleton family

`<Skeleton>`, `<SkeletonText>`, `<SkeletonCard>`, `<SkeletonListItem>`. All slow-pulse opacity; honors `prefers-reduced-motion`.

### EmptyState / LoadingState / ErrorState

Frame-level placeholders. The skeletons are inside a card grid; the EmptyState replaces the entire grid when there is nothing yet; the LoadingState replaces the grid during cold fetches.

### InlineError / Alert / WidgetError

- `<InlineError>` is field-level error text below a control.
- `<Alert>` is a block-level message with semantic variants: `default`, `success`, `warning`, `destructive`, `info`.
- `<WidgetError>` is a card-level localized error state with an optional retry button. Use it inside widgets and lists where a single data source fails but the rest of the page should remain usable. Import from `@/components/ui/widget-error`.

### Progress / Spinner

- `<Progress>` is a determinate linear bar for journal extraction / AI summary feedback.
- `<Spinner>` is a standalone loading indicator for buttons and small surfaces.

## Display

### Badge

Pill-shaped status indicator. Variants:

| Variant | Use |
| --- | --- |
| `default` | Primary chip |
| `secondary` | Neutral chip |
| `outline` | Low-emphasis chip |
| `success` | Completed task, on-track |
| `warning` | Upcoming deadline |
| `destructive` | Overdue, error |
| `focus` | Orovi focus-mode accent |

### Avatar

Initials-only for Phase 1.2; the Phase 1.3 release adds Supabase image URL support.

### Separator

`<Separator orientation="horizontal|vertical" decorative={true|false}>` — use `decorative` true for a visual-only rule between sections; false only when the separator carries meaning for AT users (rare).

### Toast (`toast()` / `<Toaster>`)

Sonner-based façade. Import from `@/components/ui/toast-helpers`; never import `sonner` directly. The canonical `<Toaster>` lives in `components/providers/toast-provider.tsx`.

### Command Palette (`<CommandPalette>`)

Global `Cmd+K` / `Ctrl+K` surface. Registers navigation and action groups.
State is held in `GlobalUIProvider` so any component can open it.

### Notification Center (`<NotificationCenter>`)

Topbar bell trigger with unread badge. Opens a popover inbox listing
`Notification` items. Supports mark-as-read, mark-all-read, and dismiss.

### Error States (`<ApiErrorState>`, `<OfflineState>`, etc.)

Reusable error states that map `ApiError` categories and codes to designed
UI. Use `ApiErrorState` when you have an `ApiError`; use the named states
for offline/timeout/permission/rate-limit scenarios.

### Loading States (`<PageLoading>`, `<SectionLoading>`, `<SkeletonCard>`, `<SkeletonList>`)

Standardized loading surfaces. `PageLoading` is for route `loading.tsx`;
`SectionLoading` is for localized in-card loading; `SkeletonCard` and
`SkeletonList` are layout-matched placeholders.

```
toast("Saved")
toast.success("Done")
toast.error("Couldn't save", { description: error.message })
toast.promise(fetch(...), { loading: "Saving", success: "Saved", error: "Failed" })
```

### StatCard / MetricCard

Composite dashboard cards built from `Card`, `Badge`, and typography tokens.
- `<StatCard label value badge footer />`
- `<MetricCard label value delta trend footer />`

### SectionHeader / PageHeader

- `<SectionHeader title description action />` for page sub-sections.
- `<PageHeader title back description action />` for top-of-page headings.

## AI Chat Workspace

The Chat components are feature-local because they compose a conversation experience. They reuse shared primitives (`Textarea`, `Button`, `EmptyState`, `ApiErrorState`, `PageLoading`, `ScrollArea`) and follow the same a11y rules.

### `<ChatMessage>`

`import { ChatMessage } from "@/app/chat/components/chat-message"`

Renders a single conversation bubble. User messages align right and use a primary background; assistant messages align left and render Markdown. Each message exposes its role via `aria-label` and shows a formatted timestamp.

### `<ChatComposer>`

`import { ChatComposer } from "@/app/chat/components/chat-composer"`

Multi-line chat input. Submit with `Enter`; `Shift+Enter` inserts a newline. Disabled while a response is streaming. The send button is an icon-only button with a required `iconLabel`.

### `<ChatConversationView>`

`import { ChatConversationView } from "@/app/chat/components/chat-conversation-view"`

Active conversation surface. Fetches server messages, renders optimistic user / streaming assistant messages, auto-scrolls as content grows, and wires the composer to `useChatStream`. The message list carries `aria-live="polite"` so screen readers announce incoming messages.

### `<ChatSidebar>`

`import { ChatSidebar } from "@/app/chat/components/chat-sidebar"`

Conversation list with a "New chat" button, a search input that filters the
loaded recent chats, loading skeleton, error retry, active-conversation
highlighting via `aria-current="page"`, and per-conversation rename/delete
actions. Rename and delete currently update the local TanStack Query cache
until the backend endpoints (B-28) land.

### `<ChatEmptyState>`

`import { ChatEmptyState } from "@/app/chat/components/chat-empty-state"`

Welcoming empty surface for a new chat. Displays a few starter prompts that can seed the first message.

### `<StreamingIndicator>`

`import { StreamingIndicator } from "@/app/chat/components/streaming-indicator"`

Animated "Orovi is writing…" cue with a screen-reader live region and a `prefers-reduced-motion` safe fallback.

### `<ChatContextPanel>`

`import { ChatContextPanel } from "@/app/chat/components/chat-context-panel"`

Right-side context inspector placeholder. Reserves UI space for backend-provided context (memories, tasks, journal entries, and tool execution traces) without fabricating data. Hidden below the large breakpoint until responsive layout is justified.

### `useChatStream`

`import { useChatStream, useConversations, useConversation } from "@/hooks/use-ai-chat"`

Hooks for listing conversations, fetching history, and streaming a new message. `useChatStream` reads the backend NDJSON stream line-by-line and exposes partial text via `streamedText`.

## Journal Workspace

The Journal components are feature-local (not in the shared UI library) because they compose the notebook experience. They reuse shared primitives (`Textarea`, `SearchInput`, `EmptyState`, `ApiErrorState`, `PageLoading`) and follow the same a11y rules.

### `<JournalWritingSurface>`

`import { JournalWritingSurface } from "@/app/(app)/journal/components/journal-writing-surface"`

Renders the writing area for a single journal entry. Responsibilities:
- Display the entry date, word count, and estimated reading time.
- Debounce content changes and autosave via `useSaveJournal`.
- Show save-status indicators: *Saving…*, *Saved*, *Conflict detected*, *Offline*, *Save failed*.
- Expose an accessible `<textarea>` with `aria-label="Journal entry content"`.

### `<JournalCalendar>`

`import { JournalCalendar } from "@/app/(app)/journal/components/journal-calendar"`

Month grid with previous/next navigation. Days that have an entry link to `/journal/{entry_id}`. The currently selected entry receives `aria-current="page"`. Loading state uses `SkeletonList`.

### `<JournalRecentList>`

`import { JournalRecentList } from "@/app/(app)/journal/components/journal-recent-list"`

Compact recent-entries list for the sidebar. Each item shows the date, word count, and a one-line preview. Active entry is highlighted with `aria-current="page"`.

### `<JournalSidebar>`

`import { JournalSidebar } from "@/app/(app)/journal/components/journal-sidebar"`

Composite notebook sidebar used by the journal layout. Contains Today/Search navigation, a search input (submits on Enter), `JournalCalendar`, and `JournalRecentList`.

### `<JournalSearch>`

`import { JournalSearch } from "@/app/(app)/journal/components/journal-search"`

Search input + ranked hit list. Renders FTS5 `<<token>>` delimiters as highlighted `<mark>` elements and links each hit to its entry. Also shows `localStorage`-backed recent searches and clickable tag filters derived from result hits.

### `<JournalCalendar>`

`import { JournalCalendar } from "@/app/(app)/journal/components/journal-calendar"`

Month grid with previous/next navigation. Days that have an entry link to `/journal/{entry_id}`. Supports `variant="large"` for the full-page calendar and `showToday` for a Today shortcut button.

### `<JournalEntryNav>`

`import { JournalEntryNav } from "@/app/(app)/journal/components/journal-entry-nav"`

Previous / Next entry navigation. Builds a chronological view from the recent-entries list and locates the active entry. Disabled buttons indicate no adjacent entry. A dedicated backend endpoint (see B-24) would be more reliable for large journals.

### `<JournalHistory>`

`import { JournalHistory } from "@/app/(app)/journal/components/journal-history"`

Revision history browser (UI only). Opens a sheet showing the current revision and a notice that full history browsing requires a backend endpoint (`GET /api/v1/journal/{id}/revisions`).

### `<JournalInsights>`

`import { JournalInsights } from "@/app/(app)/journal/components/journal-insights"`

Future-facing knowledge panel. Opens a sheet with placeholder sections for AI Summary, Related Entries, Backlinks, and Extracted Memories. Uses the entry's `extraction_status` to show the current extraction state.

### `<JournalToolbar>`

`import { JournalToolbar } from "@/app/(app)/journal/components/journal-toolbar"`

Icon-button formatting toolbar for the editor. Includes bold, italic, heading, list, checklist, blockquote, code, link, focus mode, and preview toggles. Every icon-only button has an `aria-label` containing its keyboard shortcut.

## Shared display utilities

### `<MarkdownPreview>`

`import { MarkdownPreview } from "@/components/markdown-preview"`

Read-only preview of a markdown string. Uses the project's dependency-free `renderMarkdown` helper so the preview is consistent across the journal editor, chat messages, and any other read-only markdown surface. Fenced code blocks are hydrated on the client with a copy button.

## Journal Workspace


`import { useMarkdownShortcuts } from "@/hooks/use-markdown-shortcuts"`

Hook that returns a `keydown` handler for the editor. Bound to `Ctrl`/`Cmd` + `B/I/H/L/Shift+L/Shift+./K/Shift+K`.

## Layout

### `<AppShell>`

`topbar?: ReactNode` + `sidebar?: ReactNode` + `children`. The sidebar goes away below the tablet breakpoint; Page renders full-width. Consumers add a hamburger to the topbar that opens a `<Sheet>` if they want drawer behavior below md.

### `<Container>`, `<Section>`, `<Grid>`, `<Stack>`, `<Inline>`, `<Spacer>`

See [`03-folder-structure.md`](./03-folder-structure.md). The gap scales are typed as `"none" | "xs" | "sm" | "md" | "lg" | "xl"`.

- `<Grid>` maps `cols={[sm, md, lg]}` to static Tailwind classes.
- `<Show>` / `<Hide>` use native Tailwind breakpoints.

### `<Topbar>` (compound)

`Topbar.Brand | Topbar.Slot`. Slots are zero-config flex children between the brand and the trailing utilities.

### `<Sidebar>`

Two variants: `persistent` (default; always visible on tablet landscape) and `drawer` (mobile; slides over). Consumers open it via `<Sheet>`.

### `<NavLink>`

Next-aware `<a>`. Highlights itself when its destination matches the current pathname. `children` may also be a function of `{ isActive }` so active indicators can be rendered without duplicating route matching logic.

### `<ScrollArea>`

Custom scrollable container with design-token scrollbars. Use inside fixed-height panels.

### `<Pagination>` / `<Breadcrumb>`

- `<Pagination>` renders numbered page buttons with prev/next and ellipsis truncation for large counts.
- `<Breadcrumb>` renders semantic `<nav>` + `<ol>` for secondary navigation depth.

## Settings workspace

Local feature components for the `/settings` workspace. They are intentionally
kept in `app/(app)/settings/components/` because they compose the settings
experience and are not meant for general reuse outside that domain.

### `SettingsSection` / `SettingsCard`

`SettingsSection` provides the page-level heading + description.
`SettingsCard` wraps a group of related controls in a `Card`.

### `SettingsRow`

A flex row pairing a label + description on the left with a control on the
right. Generates a control id automatically, but consumers should pass an
explicit `htmlFor` + matching control `id` for predictable accessibility.

### `TogglePreference` / `SelectPreference`

Convenience wrappers around `SettingsRow` + `Switch` and `Select`. They handle
label binding and follow the project form/accessibility patterns.

### `PlaceholderCard`

A card for backend-dependent settings. Renders a clear "Backend integration
required" notice with the feedback ID and any disabled child controls.

### `SaveStatusIndicator`

`import { SaveStatusIndicator } from "@/app/(app)/settings/components/save-status-indicator"`

Inline micro-component that communicates `idle | saving | saved | error` state
for a preference. Uses subtle motion for the saving state and respects the
project's color roles for success and error.

### `ConnectedServiceCard`

`import { ConnectedServiceCard } from "@/app/(app)/settings/components/connected-service-card"`

Card for a third-party integration (Google, Spotify, etc.) showing its name,
description, connection status, last-sync time, and connect/disconnect action.
The action is intentionally disabled until the backend OAuth flow (B-64) lands.

### `SecuritySessionRow`

`import { SecuritySessionRow } from "@/app/(app)/settings/components/security-session-row"`

Row for an active login session with device icon, name, location, last-active
time, and a revoke action. The current session is visually distinguished and
cannot be revoked from itself.

### `useMockPreferenceSave`

`import { useMockPreferenceSave } from "@/app/(app)/settings/hooks/use-mock-preference-save"`

Simulates the full save experience (optimistic state, saving indicator, success
or error toast) for settings whose backend endpoints are not yet implemented.

## Search

### `CommandPalette`

`import { CommandPalette } from "@/components/ui/command-palette"`

Global universal search and command surface. Opens with `Cmd+K` / `Ctrl+K` or
the topbar search button. Renders quick actions, recent searches, and
backend-driven categorized results. Built on `cmdk` so keyboard navigation,
roving focus, and escape-to-close come for free. Search logic lives in the
backend (currently mocked via `searchGlobal`); the frontend only presents
results.

### `SearchResultItem`

`import { SearchResultItem } from "@/components/ui/search-result"`

Presentational card for a single search hit. Displays title, subtitle, category
badge, preview, breadcrumbs, and last-updated timestamp. The category badge is
hidden on small viewports and shown on large viewports to keep the card
readable on a tablet.

### `CommandLoading`

`import { CommandLoading } from "@/components/ui/command"`

`cmdk` primitive wrapper used to indicate async search inside the command
palette. Rendered while `useSearch` is fetching.

### `useSearch` / `useRecentSearches`

`import { useSearch, useRecentSearches } from "@/hooks/use-search"`

- `useSearch(query)` — TanStack Query hook around the global search API. It is
  disabled for empty/whitespace queries so the UI can show quick actions and
  recents instead.
- `useRecentSearches()` — localStorage-backed LRU history of selected hits.
  Exposes `addRecentSearch`, `removeRecentSearch`, and `clearRecentSearches`.

### `PreviewPanel`

`import { PreviewPanel } from "@/components/ui/preview-panel"`

Side panel that surfaces metadata for the active command-palette item. Renders
a category-specific field list for search hits and a simple description for
quick actions. Hidden below the large breakpoint; on desktop it sits beside the
result list. Data is backend-provided; until the preview endpoint (B-90) lands,
`getPreviewDetails` derives a realistic preview from the hit metadata.

### `SearchResultSkeleton`

`import { SearchResultSkeleton } from "@/components/ui/search-result"`

Loading placeholder for a list of search results. Use inside `CommandLoading`
when fetching global search results.

### `useSearchCollections`

`import { usePinnedResults, useFrequentPages, useFavorites, useSearchHistory, useRecentCommands } from "@/hooks/use-search-collections"`

- `usePinnedResults()` — pinned shortcuts with localStorage pin/unpin. Defaults
  to the backend-shaped mock pinned list.
- `useFrequentPages()` — backend-shaped frequently used pages (currently
  mocked).
- `useFavorites()` — favorites placeholder until the backend favorites
  endpoint (B-87) lands.
- `useSearchHistory()` — every selected search hit, persisted locally.
- `useRecentCommands()` — every executed quick action, persisted locally.

### `search-preview`

`import { getPreviewDetails } from "@/lib/api/search-preview"`

Typed preview contract and a frontend-only helper that derives a realistic
preview from a `SearchHit`. The real implementation should call the backend
preview endpoint documented in B-90.

## A11y ledger

| Component | Critical a11y note |
| --- | --- |
| Button | `size="icon"` requires `iconLabel` (warns in dev). |
| Input / Textarea | `aria-invalid="true"` flips ring to destructive. |
| Dialog / Sheet / Drawer | Focus trap + Esc close; on close, focus returns to the trigger automatically. |
| Tabs | Arrow keys move between triggers; Home/End jump to ends. |
| Accordion | Trigger expands/collapses on click/Enter/Space. |
| Popover / Tooltip / ContextMenu | Keyboard accessible by default. |
| Toast | `aria-live="polite"` for non-error, `"assertive"` for error (sonner default). |
| EmptyState | `role="status"` + `aria-live="polite"` so AT users hear "No tasks" without interrupting. |
| ErrorState | `role="alert"`. |
| InlineError | `role="alert"` + `aria-describedby` linked from the control. |
| Skeleton | `role="status"` + `aria-busy="true"` so AT users hear content is loading. |
| Alert | `role="alert"` and semantic color variants. |
| Combobox | Search input + option list with keyboard navigation. |
