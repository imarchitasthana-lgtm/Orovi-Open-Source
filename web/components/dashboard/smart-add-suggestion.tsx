"use client";

import * as React from "react";
import { Sparkles } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import {
  buildWorkspaceDraftStream,
  type WorkspaceDraftEvent,
} from "@/lib/widgets/ai-suggestions-stream";
import { getWidgetDefinition } from "@/lib/widgets/registry";
import type { WorkspaceDraft } from "@/lib/widgets/ai-suggestions";
import type { WorkspacePreset } from "@/lib/widgets/types";

/**
 * `<SmartAddSuggestion>` — streaming workspace suggestion surface.
 *
 * Phase-2 of the personalization meta-layer.
 *
 *   - Calls `buildWorkspaceDraftStream(prompt)`.
 *   - Each event updates local component state: `preset`, `name`,
 *     `subhead`, then a growing list of widgets.
 *   - The preview animates widget chips arriving one-by-one as the
 *     stream yields `widget` events.
 *   - The `complete` event carries the full `WorkspaceDraft`. The
 *     user's Apply click commits it as a SINGLE `ADD_WORKSPACE`
 *     reducer event — never per-widget — to avoid thrashing the
 *     outbox queue.
 *
 * Round-2 fix: previously the streamer emitted one reducer hit
 * per widget; the sync hook would queue N entries per drag-resize.
 * The component now dispatches only `onApply(draft)` at the end.
 */

export interface SmartAddSuggestionProps {
  onApply: (draft: WorkspaceDraft) => void;
  onDismiss: () => void;
  className?: string;
}

type Surface = "idle" | "streaming" | "preview" | "complete";

interface SurfaceState {
  surface: Surface;
  preset?: WorkspacePreset;
  name?: string;
  subhead?: string;
  widgets: WorkspaceDraft["widgets"];
  draft?: WorkspaceDraft;
}

const INITIAL_STATE: SurfaceState = {
  surface: "idle",
  widgets: [],
};

export function SmartAddSuggestion({
  onApply,
  onDismiss,
  className,
}: SmartAddSuggestionProps) {
  const [prompt, setPrompt] = React.useState("");
  const [state, setState] = React.useState<SurfaceState>(INITIAL_STATE);
  const abortRef = React.useRef<AbortController | null>(null);

  // Cancel any in-flight stream when the component unmounts or the
  // prompt is cleared — prevents zombie async tasks from mutating
  // state on an unmounted component.
  React.useEffect(() => {
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  const startStream = React.useCallback(
    async (nextPrompt: string) => {
      if (!nextPrompt.trim()) {
        abortRef.current?.abort();
        setState(INITIAL_STATE);
        return;
      }
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setState({ surface: "streaming", widgets: [] });

      try {
        for await (const event of buildWorkspaceDraftStream(nextPrompt, {
          signal: controller.signal,
          delayMsPerEvent: 80,
        })) {
          if (controller.signal.aborted) return;
          applyEvent(setState, event);
        }
      } catch {
        /* aborted — silent exit */
      }
    },
    [],
  );

  React.useEffect(() => {
    void startStream(prompt);
  }, [prompt, startStream]);

  return (
    <section
      role="dialog"
      aria-label="Suggest a workspace"
      className={cn(
        "flex flex-col gap-4 rounded-2xl border border-primary/40 bg-card/70 p-5 shadow-elev-2",
        className,
      )}
    >
      <header className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary"
        >
          <Sparkles className="h-4 w-4" />
        </span>
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
            Layout suggestion
          </p>
          <h3 className="text-base font-semibold text-foreground">
            Tell Orovi what kind of workspace you want.
          </h3>
          <p className="text-xs text-muted-foreground">
            Try “Create a study dashboard&rdquo; or &ldquo;Build a startup workspace&rdquo;.
            Orovi matches keywords to built-in layouts you can refine.
          </p>
        </div>
      </header>

      <label className="block">
        <span className="sr-only">Describe the workspace you want</span>
        <input
          type="text"
          autoFocus
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe the workspace you want..."
          className="w-full rounded-xl border border-border bg-bg/60 px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
        />
      </label>

      {state.draft ? (
        <WorkspaceDraftPreview draft={state.draft} />
      ) : state.widgets.length > 0 ? (
        <StreamingPreview state={state} />
      ) : (
        <PromptHints />
      )}

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-xl border border-border bg-card/70 px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          Close
        </button>
        <button
          type="button"
          disabled={!state.draft}
          onClick={() => state.draft && onApply(state.draft)}
          className={cn(
            "rounded-xl border border-primary bg-primary/15 px-3 py-1.5 text-sm text-primary",
            "disabled:cursor-not-allowed disabled:opacity-60",
          )}
        >
          {state.surface === "complete" ? "Apply workspace" : "Apply preview"}
        </button>
      </div>
    </section>
  );
}

function applyEvent(
  setState: React.Dispatch<React.SetStateAction<SurfaceState>>,
  event: WorkspaceDraftEvent,
) {
  switch (event.type) {
    case "preset":
      setState((prev) => ({ ...prev, preset: event.preset }));
      return;
    case "name":
      setState((prev) => ({ ...prev, name: event.name }));
      return;
    case "subhead":
      setState((prev) => ({ ...prev, subhead: event.subhead }));
      return;
    case "widget":
      setState((prev) => ({ ...prev, widgets: [...prev.widgets, event.widget] }));
      return;
    case "complete":
      setState((prev) => ({
        ...prev,
        surface: "complete",
        widgets: event.draft.widgets,
        draft: event.draft,
      }));
      return;
  }
}

function StreamingPreview({ state }: { state: SurfaceState }) {
  return (
    <div
      role="status"
      aria-live="polite"
      data-surface={state.surface}
      className="space-y-3 rounded-xl border border-border/40 bg-bg/50 p-4"
    >
      {state.preset ? (
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
          {presetLabel(state.preset)}
        </p>
      ) : null}
      {state.name ? (
        <p className="text-sm font-semibold text-foreground">{state.name}</p>
      ) : null}
      {state.subhead ? (
        <p className="text-xs text-muted-foreground">{state.subhead}</p>
      ) : null}
      <ul className="grid grid-cols-2 gap-1">
        {state.widgets.map((widget, idx) => {
          const def = getWidgetDefinition(widget.kind);
          return (
            <li
              key={widget.id}
              className="rounded-lg border border-border/40 bg-card/70 px-2.5 py-1.5 text-xs text-foreground motion-safe:animate-fade-in"
              data-streamed-index={idx}
            >
              {def?.label ?? widget.kind}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function WorkspaceDraftPreview({ draft }: { draft: WorkspaceDraft }) {
  return (
    <div
      role="status"
      className="space-y-3 rounded-xl border border-primary/40 bg-bg/50 p-4"
    >
      <div className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
          {presetLabel(draft.preset)}
        </p>
        <p className="text-sm font-semibold text-foreground">{draft.name}</p>
        <p className="text-xs text-muted-foreground">{draft.subhead}</p>
        {draft.headline ? (
          <p className="text-xs text-muted-foreground">{draft.headline}</p>
        ) : null}
      </div>
      <ul className="grid grid-cols-2 gap-1">
        {draft.widgets.map((w) => {
          const def = getWidgetDefinition(w.kind);
          return (
            <li
              key={w.id}
              className="rounded-lg border border-border/40 bg-card/70 px-2.5 py-1.5 text-xs text-foreground"
            >
              {def?.label ?? w.kind}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function PromptHints() {
  const hints: { preset: WorkspacePreset; text: string }[] = [
    { preset: "morning", text: "Create a morning dashboard" },
    { preset: "study", text: "Build me a study dashboard" },
    { preset: "business", text: "I want a startup workspace" },
    { preset: "creative", text: "Make a creative dashboard" },
    { preset: "deep_work", text: "Help me focus with deep work" },
    { preset: "personal_growth", text: "Personal growth dashboard" },
  ];
  return (
    <ul className="grid grid-cols-2 gap-2">
      {hints.map((h) => (
        <li
          key={h.preset}
          className="rounded-lg border border-border/40 bg-card/70 px-2.5 py-1.5 text-[11px] text-muted-foreground"
        >
          {h.text}
        </li>
      ))}
    </ul>
  );
}

function presetLabel(preset: WorkspacePreset): string {
  return preset
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
