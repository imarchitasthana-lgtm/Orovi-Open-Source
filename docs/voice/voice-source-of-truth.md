# Orovi — Voice Source of Truth

> Layer: 15 — Voice AI Experience
> Owner: `web/lib/voice/**`, `web/hooks/{use-voice-*}.ts`, `web/components/voice/**`, `web/app/(app)/voice/**`
> Last revised: 2026-07-29

The 15th Orovi meta-layer turns voice from "an input method" into a complete AI experience. Type-style voice is no longer required: speak like you would to a thoughtful friend, and Orovi classifies the utterance, applies the right confirmation policy, and routes it to tasks / journal / knowledge / calendar / focus / summarization / goals / memory / automation.

## What the user sees

```
Voice experience
├── Dedicated route  ·  /voice
│     Hero · Start a voice session button
│     4 feature tiles          (Natural conversation / Smart confirmation / Local-first / Memory-aware)
│     Opens: VoiceOverlay (modal)
├── Modal overlay   ·  VoiceOverlay (any surface can opt-in)
│     Header    state indicator chip + close
│     Transcript live + final + interim regions
│     Affordances  state-driven (launcher / confirmation card / action list)
│     Footer     privacy card + recent history (with delete)
└── Anywhere   ·  VoiceLauncher (settings AI category, capture composer, AI composer)
```

## Architecture

| Concern | File | Closed-set? |
|---|---|---|
| State grammar | `lib/voice/types.ts` | `VoiceState` (7), `VoiceIntentKind` (12), `ConfirmationLevel` (3), `VoiceActionId` (12) |
| State machine | `lib/voice/state-machine.ts` | `reduceVoiceSession` + `VALID_FROM_STATE` |
| Intent classifier | `lib/voice/intents.ts` | `classifyVoiceIntent` + `INTENT_TO_ACTION` |
| Confirmation policy | `lib/voice/confirmations.ts` | `confirmationLevelFor(actionId)` (12 entries) |
| Action registry | `lib/voice/actions.ts` | `VOICE_ACTIONS` (12 entries) |
| Privacy prefs / history | `lib/voice/privacy.ts` | `DEFAULT_VOICE_PRIVACY`, `addHistoryEntry`, prune / delete / clear |
| Orchestrator hook | `hooks/use-voice-session.ts` | `reduceVoiceSession` + `useVoiceCapture` |
| Action lookup hook | `hooks/use-voice-actions.ts` | thin wrapper over `lib/voice/actions` |
| History persistence | `hooks/use-voice-history.ts` | localStorage-backed with hydration safety |
| Launcher button | `components/voice/voice-launcher.tsx` | presentational, any surface uses it |
| State chip | `components/voice/voice-state-indicator.tsx` | one chip per of 7 states |
| Transcript | `components/voice/voice-transcript.tsx` | final + interim + empty |
| Action catalogue | `components/voice/voice-action-list.tsx` | 12-card grid |
| Confirmation card | `components/voice/voice-confirmation-card.tsx` | per confirmation level |
| Privacy card | `components/voice/voice-privacy-card.tsx` | toggles + retention select |
| History row | `components/voice/voice-history-row.tsx` | one utterance, deletable |
| Modal | `components/voice/voice-overlay.tsx` | composes the above |
| Dedicated route | `app/(app)/voice/{page,voice-page-interactive}.tsx` | `/voice` |

### Boundaries

The state machine union (`VoiceState`) is the closed set the entire voice UI keys off. Adding a state is a union extension and requires new cases in the reducer.

The intent grammar (`VoiceIntentKind`) is also a closed set. New intents require a new entry in `INTENT_RULES` plus a `ConfirmationLevel` binding plus an action descriptor.

The action registry (`VoiceActionId`) maps 1-1 to `VoiceIntentKind` via `INTENT_TO_ACTION`. Adding an action requires all three places (intent, action descriptor, confirmation level) to be in sync — `validateVoiceRegistry()` (Phase 2) will surface drift at module load.

### Invariants

1. Every transition the UI can drive is in `VALID_FROM_STATE` for its event kind. Removing a state requires removing the entries too.
2. Every action id has exactly one confirmation level. `EXPECTED` in `confirmations.test.ts` pins the mapping.
3. `deriveStatusTiles`-equivalent invariants: `INITIAL_SESSION.state === "ready"`, no intent on initial.
4. Privacy: `DEFAULT_VOICE_PRIVACY` is the only place where retention default lives.

## Routing

- `/voice` — dedicated voice experience (server-rendered shell, client interactive).
- Existing surfaces (`/ai`, `/capture`, settings) integrate `VoiceLauncher` for ad-hoc entry.

Settings registry binds `voice` to the **AI** category with href `/voice`. Searching "voice", "speech", "microphone" surfaces this entry.

## What was deliberately *not* changed

- The existing `useVoiceCapture` hook is the transport. We did not invent a parallel speech-recognition system.
- Existing capture composer's "voice" capture kind (`CaptureKind`) is preserved — voice meta-layer composes with it, doesn't replace it.
- AI home composer (`/ai`) already mounts its own voice mic state; we did not override it.
- `next.config.ts` already restricts `microphone=()` in Permissions-Policy — unchanged.

## Validation hooks

| Test | File |
|---|---|
| Reducer transitions + closed-set grammar | `tests/lib/voice/state-machine.test.ts` |
| Intent classifier + 12-intent coverage | `tests/lib/voice/intents.test.ts` |
| Confirmation policy + table coverage | `tests/lib/voice/confirmations.test.ts` |
| Action registry + lookup | `tests/lib/voice/actions.test.ts` |
| Privacy defaults + retention + history | `tests/lib/voice/privacy.test.ts` |
| State indicator renders every state | `tests/components/voice/voice-state-indicator.test.tsx` |
| Launcher button semantics | `tests/components/voice/voice-launcher.test.tsx` |
| Confirmation card intent + actions | `tests/components/voice/voice-confirmation-card.test.tsx` |
| Privacy card toggles + retention | `tests/components/voice/voice-privacy-card.test.tsx` |
| Overlay smoke test | `tests/components/voice/voice-overlay.test.tsx` |
| `/voice` route | `tests/app/voice/page.test.tsx` |

## When to extend

| New requirement | Touch this file |
|---|---|
| Add voice state | `lib/voice/types.ts` (union) + `state-machine.ts` (case + VALID_FROM_STATE) |
| Add intent | `lib/voice/types.ts` (union) + `intents.ts` (rule) + `actions.ts` (descriptor) |
| Add confirmation level | `lib/voice/types.ts` (union) + `confirmations.ts` + every component |
| Add action id | `lib/voice/types.ts` + `actions.ts` + `confirmations.ts` (table entry) + `intents.ts` (mapping) |
| Restyle overlay | `components/voice/voice-overlay.tsx` only |
| Add keyboard shortcut to launch voice | mount `VoiceOverlay` in a top-level provider (Phase 2) |

## Open follow-ups

- Wire `useOnline` + `useDeviceProfile` into `use-voice-session` so `capabilities.micGranted` reflects real OS state and the locale respects the active surface.
- Stream AI responses via `chatStream` in the overlay's `thinking → responding` arc, so the voice surface is a true AI-medium twin of chat.
- Persist the voice session's last transcript + intent graph so the user can resume a voice session across page reloads.
- Add axe-core a11y sweep across `/voice` + the overlay (locked reduced-motion + screen-reader + keyboard nav contracts).
- Local Whisper / on-device speech recognition adapter — current transport is web SpeechRecognition only.
- Multi-locale landing: `SUPPORTED_LOCALES` is already defined but no UI surfaces it; ship a `<select>` in `/settings/voice` for it.

## Visual contract reminder

The voice layer is part of Orovi's premium visual identity — same tokens as chat, capture, and the dashboard. It must read as `calm, intelligent, trustworthy` — not as a control-room view. Waveform-orbed animations stay subtle; state transitions use slide-up not bounce; reduced-motion is locked in via `motion-safe:`.
