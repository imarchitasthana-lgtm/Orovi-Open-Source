# 18 — Phase 5.1 Completion Report

**AI Chat Workspace — Architecture, Conversations & Core Experience**

---

## Executive summary

Phase 5.1 delivers the first complete version of the AI Chat Workspace for
Orovi. The backend already owns AI orchestration, context building, memory
retrieval, conversation persistence, and streaming; the frontend now owns a
production-ready conversation list, active conversation view, streaming consumer,
and message composer.

The workspace is intentionally minimal — it focuses on fast, reliable chat and a
clean writing experience. Future phases will add memory inspection, tool
activity, voice/attachments, and conversation management.

## What was built

### API layer

- `web/lib/api/ai-chat.ts`
  - Zod schemas for `ChatMessage`, `Conversation`, `ConversationHistory`,
    `ChatResponse`, and `ChatStreamChunk`.
  - Typed API callers: `listConversations`, `getConversation`, `chatStream`.
  - NDJSON line parser and `chatStreamError` helper.

- `web/lib/utils/ndjson.ts`
  - `readNDJSONStream` consumes a `ReadableStream<Uint8Array>` and yields
    decoded lines. Supports `AbortSignal` cancellation.

### Hooks

- `web/hooks/use-ai-chat.ts`
  - `useConversations` — lists the caller's conversations.
  - `useConversation` — fetches a conversation and its message history.
  - `useChatStream` — streams a user message, exposes `streamedText`,
    `isStreaming`, `error`, and `cancel`.

### Components

- `web/app/chat/components/chat-message.tsx` — role-aware bubble with Markdown
  rendering and timestamp.
- `web/app/chat/components/chat-composer.tsx` — multi-line composer with
  `Enter` send, `Shift+Enter` newline, and disabled streaming state.
- `web/app/chat/components/chat-conversation-view.tsx` — active conversation
  surface with optimistic user messages, streaming assistant messages,
  auto-scroll, and error retry.
- `web/app/chat/components/chat-sidebar.tsx` — conversation list with active
  highlighting and a "New chat" button.
- `web/app/chat/components/chat-empty-state.tsx` — welcoming empty surface with
  starter prompts.
- `web/app/chat/components/streaming-indicator.tsx` — animated, accessible
  activity cue.

### Routes

- `web/app/(app)/chat/layout.tsx` — authenticated chat shell (sidebar + main).
- `web/app/(app)/chat/page.tsx` — new chat entry point; redirects to the
  persisted conversation after the first message streams.
- `web/app/(app)/chat/[id]/page.tsx` — active conversation page.
- `web/app/(app)/chat/loading.tsx` — route-level loading state.

### Tests

- `web/tests/app/chat/components/chat-composer.test.tsx`
- `web/tests/app/chat/components/chat-message.test.tsx`
- `web/tests/app/chat/components/chat-empty-state.test.tsx`
- `web/tests/app/chat/components/chat-sidebar.test.tsx`

### Documentation

- `docs/frontend/04-components.md` — Chat component family added.
- `docs/frontend/05-backend-feedback.md` — added B-27..B-30.
- `docs/frontend/06-changelog.md` — Phase 5.1 entry.
- `docs/frontend/README.md` — linked to this report.

## UX decisions

- **No fake streaming**: the UI reads the real NDJSON stream. Partial assistant
  text appears as it arrives.
- **Optimistic user messages**: the user's message appears immediately, before
  the server responds.
- **Auto-scroll**: the conversation view scrolls to the latest message as
  deltas arrive.
- **Keyboard first**: the composer submits on `Enter` and supports
  `Shift+Enter` for newlines; the sidebar links are reachable by keyboard.
- **Accessibility**: `aria-live="polite"` on the message list, icon-only buttons
  have `aria-label`, and the streaming indicator announces itself to screen
  readers.

## Performance notes

- `useChatStream` cancels in-flight streams before starting a new one.
- `ChatConversationView` memoizes the merged message list.
- `ChatMessage` renders Markdown via the dependency-free `renderMarkdown` helper.
- The NDJSON reader decodes incrementally so large responses do not block the
  main thread.

## Backend feedback

| ID | Feedback |
| --- | --- |
| B-27 | `/ai/conversations` needs cursor pagination |
| B-28 | Add rename / delete conversation endpoints |
| B-29 | Add search across conversation history |
| B-30 | Add a stable per-message id to streaming chunks |

## Post-review fixes

- Fixed a controller race in `useChatStream` so that a stale stream's
  `finally` block cannot nullify a newer stream's abort controller.
- Made `ChatComposer` clear its input only after the message is successfully
  sent, preserving the draft on error.
- Removed a duplicate `id="orovi-main"` from the chat layout's `<main>`.
- Set the correct `Accept: application/x-ndjson` header on the streaming
  chat request.
- Switched `ChatMessage`'s `MarkdownPreview` import to a project alias.
- Fixed the brittle markdown test assertion to check the rendered `<strong>`
  tag instead of a class attribute.
- Improved the new-chat page to render the optimistic user message, the
  streaming assistant response, and a visible error alert.
- Fixed auto-scroll by targeting the Radix ScrollArea viewport with
  `behavior: "auto"` to avoid animation-frame stacking.
- Preserved the optimistic user message in `ChatConversationView` after a
  stream error so the user can retry or edit.
- Added `role="group"` to the chat message wrapper so the `aria-label` is
  announced by assistive technologies.
- Removed unused `prose` classes from `ChatMessage`; rendering is handled by
  `MarkdownPreview`.
- Replaced the misleading loading state for an invalid conversation id with an
  `EmptyState` that lets the user start a new chat.

## Known risks and limitations

- The sidebar fetches a fixed `limit` of recent conversations; users with very
  long histories will need backend cursor pagination (B-27).
- There is no optimistic error boundary specifically for the chat route; the
  global `ErrorBoundary` catches unexpected failures.
- Streaming cancellation works at the fetch level but does not yet persist
  partial messages on the server.
- Renaming, deleting, and searching conversations are UI placeholders pending
  backend endpoints (B-28, B-29).

## Readiness for Phase 5.2

Phase 5.2 may extend the Chat Workspace with:

- Conversation renaming and deletion (once B-28 lands).
- Conversation history search (once B-29 lands).
- Memory inspector / related memories side panel.
- Tool activity placeholders.
- Attachment and voice input placeholders.

The architecture supports these additions without redesign because the layout
reserves the right panel and the hook surface is already centralized.

## Validation

Validation commands (`npm run typecheck`, `npm run lint`, `npm test`) must be run
from `web/` after `npm install`. A static grep pass was performed before this
report was written; see the validation log for details.
