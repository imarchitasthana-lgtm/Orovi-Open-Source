"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Check, Loader2, CloudOff, Minimize2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useSaveJournal } from "@/hooks/use-journal";
import { journalEntryQueryKey, journalTodayQueryKey, type JournalEntry } from "@/lib/api/journal";
import { ApiError } from "@/lib/api/errors";
import { countWords, readingTimeMinutes } from "@/lib/utils/text";
import { applyMarkdownShortcut, type MarkdownAction } from "@/lib/utils/markdown";

import { MarkdownPreview } from "@/components/markdown-preview";
import { useMarkdownShortcuts } from "@/hooks/use-markdown-shortcuts";

import { JournalHistory } from "./journal-history";
import { JournalInsights } from "./journal-insights";
import { JournalToolbar } from "./journal-toolbar";

export interface JournalWritingSurfaceProps {
  entry: JournalEntry;
  readOnly?: boolean;
}

type SaveStatus = "idle" | "saving" | "saved" | "conflict" | "offline" | "error";

const SAVE_DELAY_MS = 800;
const DISPLAY_THROTTLE_MS = 200;

export function JournalWritingSurface({ entry, readOnly = false }: JournalWritingSurfaceProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const revisionIdRef = useRef(entry.revision_id);
  const dirtyRef = useRef(false);
  const saveInFlightRef = useRef(false);
  const lastSavedContentRef = useRef(entry.content);
  const saveTimeoutRef = useRef<number | null>(null);
  const displayThrottleRef = useRef<number | null>(null);
  const pendingContentRef = useRef(entry.content);

  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [displayContent, setDisplayContent] = useState(entry.content);

  const { mutate: save } = useSaveJournal(entry.id);
  const queryClient = useQueryClient();

  useEffect(() => {
    revisionIdRef.current = entry.revision_id;
  }, [entry.revision_id]);

  // Sync with server entry when it changes (e.g., conflict reload).
  useEffect(() => {
    const el = textareaRef.current;
    if (dirtyRef.current) return;
    if (el && el.value !== entry.content) {
      el.value = entry.content;
      lastSavedContentRef.current = entry.content;
      pendingContentRef.current = entry.content;
      dirtyRef.current = false;
      setDisplayContent(entry.content);
    }
  }, [entry.content]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (dirtyRef.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  const scheduleDisplayUpdate = useCallback(() => {
    pendingContentRef.current = textareaRef.current?.value ?? "";
    if (displayThrottleRef.current) return;
    displayThrottleRef.current = window.setTimeout(() => {
      displayThrottleRef.current = null;
      setDisplayContent(pendingContentRef.current);
    }, DISPLAY_THROTTLE_MS);
  }, []);

  const handleReload = useCallback(() => {
    dirtyRef.current = false;
    queryClient.invalidateQueries({ queryKey: journalTodayQueryKey });
    queryClient.invalidateQueries({ queryKey: journalEntryQueryKey(entry.id) });
    setSaveStatus("idle");
  }, [entry.id, queryClient]);

  const flushSave = useCallback(function flushLatest() {
    if (readOnly || saveInFlightRef.current) return;
    const value = pendingContentRef.current;
    if (value === lastSavedContentRef.current) return;
    saveInFlightRef.current = true;
    setSaveStatus("saving");
    save({ content: value, revision_id: revisionIdRef.current }, {
      onSuccess: (saved) => {
        saveInFlightRef.current = false;
        revisionIdRef.current = saved.revision_id;
        lastSavedContentRef.current = value;
        dirtyRef.current = pendingContentRef.current !== value;
        setLastSavedAt(new Date());
        if (dirtyRef.current) flushLatest();
        else setSaveStatus("saved");
      },
      onError: (error) => {
        saveInFlightRef.current = false;
        dirtyRef.current = true;
        if (error instanceof ApiError && error.code === "journal_revision_conflict") setSaveStatus("conflict");
        else if (error instanceof ApiError && (error.code === "http_error" || error.category === "RETRIABLE")) setSaveStatus("offline");
        else setSaveStatus("error");
      },
    });
  }, [readOnly, save]);

  const scheduleSave = useCallback(() => {
    if (readOnly) return;
    clearTimeout(saveTimeoutRef.current ?? undefined);
    saveTimeoutRef.current = window.setTimeout(flushSave, SAVE_DELAY_MS);
  }, [readOnly, flushSave]);

  useEffect(() => () => {
    window.clearTimeout(saveTimeoutRef.current ?? undefined);
    window.clearTimeout(displayThrottleRef.current ?? undefined);
  }, []);

  const handleChange = useCallback(() => {
    dirtyRef.current = true;
    scheduleDisplayUpdate();
    scheduleSave();
  }, [scheduleDisplayUpdate, scheduleSave]);

  const handleAction = useCallback(
    (action: MarkdownAction) => {
      const el = textareaRef.current;
      if (!el || readOnly) return;
      const start = el.selectionStart ?? 0;
      const end = el.selectionEnd ?? 0;
      const result = applyMarkdownShortcut(el.value, start, end, action);
      el.value = result.text;
      el.setSelectionRange(result.selectionStart, result.selectionEnd);
      el.focus();
      handleChange();
    },
    [handleChange, readOnly],
  );

  const handleKeyDown = useMarkdownShortcuts({ onAction: handleAction });

  const handleKeyDownWithEscape = useCallback(
    (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.key === "Escape" && focusMode) {
        event.preventDefault();
        setFocusMode(false);
        return;
      }
      handleKeyDown(event);
    },
    [focusMode, handleKeyDown],
  );

  const wordCount = useMemo(() => countWords(displayContent), [displayContent]);
  const minutes = useMemo(() => readingTimeMinutes(wordCount, 200), [wordCount]);

  const editorBody = (
    <div className="flex flex-1 flex-col overflow-hidden">
      {readOnly ? null : (
        <JournalToolbar
          onAction={handleAction}
          focusMode={focusMode}
          onToggleFocus={() => setFocusMode((f) => !f)}
          previewMode={previewMode}
          onTogglePreview={() => { setDisplayContent(pendingContentRef.current); setPreviewMode((p) => !p); }}
          className="px-0 pt-2"
        />
      )}
      <div className="relative flex flex-1 flex-col">
        {previewMode ? (
          <div className="flex-1 overflow-y-auto py-6">
            <MarkdownPreview markdown={displayContent} />
          </div>
        ) : (
          <Textarea
            id="journal-content"
            ref={textareaRef}
            defaultValue={pendingContentRef.current}
            onChange={handleChange}
            onKeyDown={handleKeyDownWithEscape}
            disabled={readOnly}
            placeholder="Start writing…"
            className="min-h-[400px] flex-1 resize-none border-0 bg-transparent px-0 py-4 text-lg leading-relaxed shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 md:text-xl md:leading-relaxed"
            aria-label="Journal entry content"
          />
        )}
      </div>
    </div>
  );

  const commonHeader = (
    <JournalHeader
      entry={entry}
      wordCount={wordCount}
      minutes={minutes}
      saveStatus={saveStatus}
      lastSavedAt={lastSavedAt}
      onReload={handleReload}
    />
  );

  if (focusMode) {
    return (
      <div
        className="fixed inset-0 z-50 flex flex-col bg-background p-4 transition-opacity duration-200 md:p-8"
        role="dialog"
        aria-label="Focus mode"
        aria-modal="true"
      >
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-border pb-4">
            {commonHeader}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setFocusMode(false)}
              title="Exit focus mode (Esc)"
            >
              <Minimize2 className="mr-2 h-4 w-4" />
              Exit focus
            </Button>
          </div>
          {editorBody}
        </div>
      </div>
    );
  }

  return (
    <div className="calm-fade-in flex h-full flex-col">
      <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
        {commonHeader}
        <div className="flex shrink-0 items-center gap-1">
          <JournalHistory entry={entry} />
          <JournalInsights entry={entry} />
        </div>
      </div>
      {editorBody}
    </div>
  );
}

interface JournalHeaderProps {
  entry: JournalEntry;
  wordCount: number;
  minutes: number;
  saveStatus: SaveStatus;
  lastSavedAt: Date | null;
  onReload: () => void;
}

function JournalHeader({
  entry,
  wordCount,
  minutes,
  saveStatus,
  lastSavedAt,
  onReload,
}: JournalHeaderProps) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
        {entry.entry_date}
      </h1>
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span>
          {wordCount} word{wordCount === 1 ? "" : "s"} · ~{minutes} min read
        </span>
        {saveStatus !== "idle" && (
          <>
            <span className="hidden text-muted-foreground/50 md:inline">·</span>
            <SaveStatusIndicator status={saveStatus} lastSavedAt={lastSavedAt} onReload={onReload} />
          </>
        )}
      </div>
    </div>
  );
}

interface SaveStatusIndicatorProps {
  status: SaveStatus;
  lastSavedAt: Date | null;
  onReload: () => void;
}

function SaveStatusIndicator({ status, lastSavedAt, onReload }: SaveStatusIndicatorProps) {
  if (status === "saving") {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground" aria-live="polite">
        <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
        Saving…
      </span>
    );
  }

  if (status === "idle") {
    return null;
  }

  if (status === "saved") {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-success" aria-live="polite">
        <Check aria-hidden="true" className="h-4 w-4" />
        Saved{lastSavedAt ? ` at ${lastSavedAt.toLocaleTimeString()}` : ""}
      </span>
    );
  }

  if (status === "conflict") {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-warning" aria-live="assertive">
        <AlertCircle aria-hidden="true" className="h-4 w-4" />
        Conflict detected —
        <button
          type="button"
          onClick={onReload}
          className="ml-1 underline underline-offset-2 hover:text-foreground"
        >
          reload and retry
        </button>
      </span>
    );
  }

  if (status === "offline") {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground" aria-live="polite">
        <CloudOff aria-hidden="true" className="h-4 w-4" />
        Offline — will retry
      </span>
    );
  }

  if (status === "error") {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-destructive" aria-live="assertive">
        <AlertCircle aria-hidden="true" className="h-4 w-4" />
        Save failed —
        <button
          type="button"
          onClick={onReload}
          className="ml-1 underline underline-offset-2 hover:text-foreground"
        >
          retry
        </button>
      </span>
    );
  }

  return null;
}
