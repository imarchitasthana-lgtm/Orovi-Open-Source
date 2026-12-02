/**
 * Orovi — AI workspace suggestion streaming.
 *
 * Same classifier + registry pipeline as `buildWorkspaceDraft`, but
 * the result is yielded as a stream of events so the UI can show the
 * draft assembling line-by-line.
 *
 * Cadence is deterministic (small delays between events). Phase-2
 * will swap the classifier for a real LLM and keep the same event
 * shape; the consumer doesn't change.
 *
 * The stream always finishes with a `complete` event carrying the
 * final WorkspaceDraft. Consumers MUST commit the draft as a single
 * reducer event (e.g. one ADD_WORKSPACE), not one event per widget
 * — otherwise localStorage thrashes and the outbox queue fills
 * up with N entries per drag-resize.
 */

import { buildWorkspaceDraft, type WorkspaceDraft } from "./ai-suggestions";

/**
 * Closed-set event taxonomy surfaced to the consumer.
 *
 *   - `preset`     The classifier picked a WorkspacePreset (the first
 *                  event in any stream).
 *   - `name`       The draft's display name resolved.
 *   - `subhead`    The draft's subhead resolved.
 *   - `widget`     One widget in `draft.widgets` resolved (emit N
 *                  times — N equals the widget count).
 *   - `complete`   The last event; carries the full WorkspaceDraft
 *                  so the consumer can commit it as one reducer
 *                  event.
 */
export type WorkspaceDraftEvent =
  | { type: "preset"; preset: WorkspaceDraft["preset"] }
  | { type: "name"; name: string }
  | { type: "subhead"; subhead: string }
  | { type: "widget"; widget: WorkspaceDraft["widgets"][number]; index: number; total: number }
  | { type: "complete"; draft: WorkspaceDraft };

/**
 * Emit a workspace draft as a stream.
 *
 *   prompt: freeform user copy.
 *   options.signal: optional AbortSignal that cancels the stream when
 *     the consumer is unmounted.
 *   options.delayMsPerEvent: cadence in milliseconds (default 80ms).
 *     Tests pass `0` for instant flows.
 */
export async function* buildWorkspaceDraftStream(
  prompt: string,
  options: { signal?: AbortSignal; delayMsPerEvent?: number } = {},
): AsyncGenerator<WorkspaceDraftEvent, void, void> {
  const { signal, delayMsPerEvent = 80 } = options;
  const draft = buildWorkspaceDraft(prompt);

  if (signal?.aborted) return;

  // Yield the classifier decision first so the consumer can label
  // the banner with the preset before widgets stream in.
  yield { type: "preset", preset: draft.preset };
  await sleep(delayMsPerEvent, signal);
  if (signal?.aborted) return;

  yield { type: "name", name: draft.name };
  await sleep(delayMsPerEvent, signal);
  if (signal?.aborted) return;

  yield { type: "subhead", subhead: draft.subhead };
  await sleep(delayMsPerEvent, signal);
  if (signal?.aborted) return;

  for (let index = 0; index < draft.widgets.length; index += 1) {
    if (signal?.aborted) return;
    const widget = draft.widgets[index];
    if (!widget) continue;
    yield {
      type: "widget",
      widget,
      index,
      total: draft.widgets.length,
    };
    await sleep(delayMsPerEvent, signal);
  }
  if (signal?.aborted) return;

  yield { type: "complete", draft };
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve();
      return;
    }
    const id = setTimeout(resolve, ms);
    if (signal) {
      signal.addEventListener(
        "abort",
        () => {
          clearTimeout(id);
          resolve();
        },
        { once: true },
      );
    }
  });
}
