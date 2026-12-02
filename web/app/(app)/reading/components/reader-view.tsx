"use client";

import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Type,
} from "lucide-react";
import Link from "next/link";
import { forwardRef, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useFocusTrap } from "@/hooks/use-focus-trap";
import type { Book } from "@/lib/api/reading";
import type { BookChapter, BookContent } from "@/lib/api/reading-content";
import { cn } from "@/lib/utils/cn";

import { useUpdateBook } from "@/hooks/use-reading";
import { MarkdownPreview } from "@/components/markdown-preview";

import { ReaderPanel } from "./reader-panel";

export type ReaderFontSize = "sm" | "base" | "lg";

export interface ReaderViewProps {
  book: Book;
  content: BookContent;
}

/**
 * `<ReaderView>` — the main reading experience for a single book.
 *
 * Responsibilities:
 * - Render the active chapter with comfortable typography.
 * - Provide previous/next chapter navigation.
 * - Track reading progress via the existing `useUpdateBook` mutation.
 * - Support a distraction-free focus mode with a focus trap.
 * - Offer a right panel with TOC, bookmarks, notes, highlights, and AI placeholders.
 */
export function ReaderView({ book, content }: ReaderViewProps) {
  const totalChapters = content.chapters.length;
  const initialChapterIndex = useMemo(() => {
    if (totalChapters === 0 || book.total_pages <= 0) return 0;
    const ratio = book.current_page / book.total_pages;
    return Math.min(totalChapters - 1, Math.max(0, Math.floor(ratio * totalChapters)));
  }, [book.current_page, book.total_pages, totalChapters]);

  const [chapterIndex, setChapterIndex] = useState(initialChapterIndex);

  // Reset `chapterIndex` when the user navigates to a different book in
  // the same `ReaderView` instance. Without this, the previously selected
  // chapter would leak into the new book record (and be persisted by the
  // autosave below). UI preferences (focusMode/panelOpen/fontSize) are
  // intentionally NOT reset — those are reader UX choices that should
  // persist across books. Sets state during render only when book.id
  // changes; otherwise no-op so we don't override manual navigation.
  //
  // The stamp gate below handles the "sync save on book swap" case
  // automatically: two books have different total_pages / totalChapters,
  // so `lastSavedStamp !== currentStamp` is true after the chapterIndex
  // reset, and a legitimate sync save with the new book's resume point
  // fires (which is desired — server state should track user position).
  const lastBookIdRef = useRef(book.id);
  if (lastBookIdRef.current !== book.id) {
    lastBookIdRef.current = book.id;
    setChapterIndex(initialChapterIndex);
  }
  const [focusMode, setFocusMode] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [fontSize, setFontSize] = useState<ReaderFontSize>("base");
  const updateBook = useUpdateBook(book.id);

  const readerScopeRef = useRef<HTMLDivElement>(null);
  const focusOverlayRef = useRef<HTMLDivElement>(null);
  const chapterRef = useRef<HTMLHeadingElement>(null);

  // Stamp captures every field whose change should trigger a persist.
  const currentStamp = useMemo(() => {
    return `${chapterIndex}|${book.total_pages}|${book.status}|${totalChapters}`;
  }, [chapterIndex, book.total_pages, book.status, totalChapters]);
  const lastSavedStamp = useRef<string>(currentStamp);

  useFocusTrap(focusOverlayRef, focusMode);

  const activeChapter = content.chapters[chapterIndex] ?? content.chapters[0];

  const progressPercent =
    totalChapters === 0
      ? 0
      : Math.min(100, Math.round(((chapterIndex + 1) / totalChapters) * 100));
  const approximatePage =
    totalChapters === 0
      ? 0
      : Math.min(book.total_pages, Math.round((chapterIndex / totalChapters) * book.total_pages));

  // Latest-value cache - updated every render. The unmount-flush effect reads
  // from here so its stale closure never sends a saved value computed from
  // an earlier render.
  const latestRef = useRef({
    approximatePage,
    status: book.status,
    totalChapters,
    currentStamp,
    mutate: updateBook.mutate,
  });
  latestRef.current = {
    approximatePage,
    status: book.status,
    totalChapters,
    currentStamp,
    mutate: updateBook.mutate,
  };

  /** Debounced save. Re-runs whenever the stamp changes (chapter, page count,
   *  status, or totalChapters) and persists the new reading state ~500ms
   *  after the user stops interacting. The mutate callback itself is read
   *  through `latestRef` so deps stay free of TanStack Query mutation
   *  wrappers (which would force the effect to re-run on every render). */
  useEffect(() => {
    if (totalChapters === 0) return;
    if (lastSavedStamp.current === currentStamp) return;

    const timeoutId = setTimeout(() => {
      lastSavedStamp.current = currentStamp;
      latestRef.current.mutate({
        current_page: approximatePage,
        last_opened_at: new Date().toISOString(),
        status: book.status === "finished" ? "finished" : "currently_reading",
      });
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [
    currentStamp,
    chapterIndex,
    book.total_pages,
    book.status,
    totalChapters,
    approximatePage,
  ]);

  /** Flush pending progress on unmount. Strictly empty deps intentionally:
   *  every value it reads comes from `latestRef`, never from closure. */
  useEffect(() => {
    return () => {
      const state = latestRef.current;
      if (state.totalChapters === 0) return;
      if (lastSavedStamp.current !== state.currentStamp) {
        state.mutate({
          current_page: state.approximatePage,
          last_opened_at: new Date().toISOString(),
          status: state.status === "finished" ? "finished" : "currently_reading",
        });
        lastSavedStamp.current = state.currentStamp;
      }
    };
  }, []);

  /** Keyboard shortcuts: f = focus, Esc = exit focus, arrows = chapter nav. */
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      const isInput =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable;

      const inScope =
        target === document.body || readerScopeRef.current?.contains(target);
      if (!inScope) return;

      if (event.key === "f" && !isInput) {
        event.preventDefault();
        setFocusMode((prev) => !prev);
        return;
      }

      if (event.key === "Escape" && focusMode) {
        event.preventDefault();
        setFocusMode(false);
        return;
      }

      if (event.key === "ArrowLeft" && !isInput) {
        event.preventDefault();
        setChapterIndex((idx) => Math.max(0, idx - 1));
        return;
      }

      if (event.key === "ArrowRight" && !isInput) {
        event.preventDefault();
        setChapterIndex((idx) => Math.min(totalChapters - 1, idx + 1));
        return;
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [totalChapters, focusMode]);

  /** Scroll to top and focus the chapter heading when it changes. */
  useEffect(() => {
    const main = document.getElementById("orovi-main");
    if (main) main.scrollTop = 0;
    chapterRef.current?.focus({ preventScroll: true });
  }, [chapterIndex]);

  const goToChapter = (index: number) => {
    setChapterIndex(Math.max(0, Math.min(totalChapters - 1, index)));
  };

  const goToPrevious = () => goToChapter(chapterIndex - 1);
  const goToNext = () => goToChapter(chapterIndex + 1);

  const fontSizeClass =
    fontSize === "sm" ? "text-base" : fontSize === "lg" ? "text-xl" : "text-lg";

  if (!activeChapter) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">
        This book has no readable chapters.
      </div>
    );
  }

  return (
    <div
      ref={readerScopeRef}
      data-reader-scope
      className="relative flex h-full min-h-0 flex-col"
    >
      <ReaderHeader
        book={book}
        progressPercent={progressPercent}
        focusMode={focusMode}
        panelOpen={panelOpen}
        onToggleFocus={() => setFocusMode((prev) => !prev)}
        onTogglePanel={() => setPanelOpen((prev) => !prev)}
        fontSize={fontSize}
        onFontSizeChange={setFontSize}
        canGoBack={chapterIndex > 0}
        canGoForward={chapterIndex < totalChapters - 1}
        onPrevious={goToPrevious}
        onNext={goToNext}
      />

      <div className="flex min-h-0 flex-1">
        <div
          className="flex-1 overflow-y-auto scroll-smooth"
          role="region"
          aria-label={`Reading content for ${book.title}`}
        >
          <ReaderBody
            activeChapter={activeChapter}
            chapterIndex={chapterIndex}
            totalChapters={totalChapters}
            fontSizeClass={fontSizeClass}
            chapterRef={chapterRef}
          />
        </div>

        {panelOpen ? (
          <ReaderPanel
            content={content}
            activeIndex={chapterIndex}
            onChapterSelect={goToChapter}
            onClose={() => setPanelOpen(false)}
          />
        ) : null}
      </div>

      {focusMode ? (
        <FocusOverlay
          ref={focusOverlayRef}
          book={book}
          progressPercent={progressPercent}
          chapterIndex={chapterIndex}
          totalChapters={totalChapters}
          fontSizeClass={fontSizeClass}
          activeChapter={activeChapter}
          onExit={() => setFocusMode(false)}
          onPrevious={goToPrevious}
          onNext={goToNext}
        />
      ) : null}
    </div>
  );
}

interface ReaderBodyProps {
  activeChapter: BookChapter;
  chapterIndex: number;
  totalChapters: number;
  fontSizeClass: string;
  chapterRef: React.RefObject<HTMLHeadingElement>;
}

function ReaderBody({
  activeChapter,
  chapterIndex,
  totalChapters,
  fontSizeClass,
  chapterRef,
}: ReaderBodyProps) {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-24 pt-6">
      <div className="mb-8 space-y-4">
        <h2
          ref={chapterRef}
          tabIndex={-1}
          className="text-2xl font-bold tracking-tight text-foreground focus:outline-none"
        >
          {activeChapter.title}
        </h2>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          Chapter {chapterIndex + 1} of {totalChapters}
        </p>
      </div>

      <article className={cn("max-w-none leading-loose", fontSizeClass)}>
        <MarkdownPreview markdown={activeChapter.markdown} />
      </article>
    </div>
  );
}

interface FocusOverlayProps {
  book: Book;
  progressPercent: number;
  chapterIndex: number;
  totalChapters: number;
  fontSizeClass: string;
  activeChapter: BookChapter;
  onExit: () => void;
  onPrevious: () => void;
  onNext: () => void;
}

const FocusOverlay = forwardRef<HTMLDivElement, FocusOverlayProps>(
  function FocusOverlay(
    {
      book,
      progressPercent,
      chapterIndex,
      totalChapters,
      fontSizeClass,
      activeChapter,
      onExit,
      onPrevious,
      onNext,
    }: FocusOverlayProps,
    ref,
  ) {
    const headingRef = useRef<HTMLHeadingElement>(null);

    useEffect(() => {
      headingRef.current?.focus({ preventScroll: true });
    }, [chapterIndex]);

    return (
      <div
        ref={ref}
        className="fixed inset-0 z-50 flex flex-col bg-background"
        role="dialog"
        aria-modal="true"
        aria-label={`Focus mode — ${book.title}`}
      >
        <div className="flex items-center justify-between border-b border-border bg-card px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={onExit}
              iconLabel="Exit focus mode"
            >
              <Minimize2 className="h-5 w-5" aria-hidden="true" />
            </Button>
            <span className="truncate font-semibold text-foreground">{book.title}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={onPrevious}
              disabled={chapterIndex === 0}
              iconLabel="Previous chapter"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </Button>
            <span className="text-sm text-muted-foreground">
              {chapterIndex + 1} / {totalChapters}
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={onNext}
              disabled={chapterIndex === totalChapters - 1}
              iconLabel="Next chapter"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </Button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto py-6">
          <ReaderBody
            activeChapter={activeChapter}
            chapterIndex={chapterIndex}
            totalChapters={totalChapters}
            fontSizeClass={fontSizeClass}
            chapterRef={headingRef}
          />
        </div>
        <div className="border-t border-border bg-card px-4 py-2">
          <div className="mx-auto flex max-w-2xl items-center gap-3">
            <Progress value={progressPercent} aria-label={`${progressPercent}% complete`} className="flex-1" />
            <span className="hidden text-xs text-muted-foreground md:inline">
              {progressPercent}%
            </span>
          </div>
        </div>
      </div>
    );
  },
);

interface ReaderHeaderProps {
  book: Book;
  progressPercent: number;
  focusMode: boolean;
  panelOpen: boolean;
  onToggleFocus: () => void;
  onTogglePanel: () => void;
  fontSize: ReaderFontSize;
  onFontSizeChange: (size: ReaderFontSize) => void;
  canGoBack: boolean;
  canGoForward: boolean;
  onPrevious: () => void;
  onNext: () => void;
}

function ReaderHeader({
  book,
  progressPercent,
  focusMode,
  panelOpen,
  onToggleFocus,
  onTogglePanel,
  fontSize,
  onFontSizeChange,
  canGoBack,
  canGoForward,
  onPrevious,
  onNext,
}: ReaderHeaderProps) {
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-card px-4 py-3 shadow-elevation1">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-2">
          <Button variant="ghost" size="icon" asChild iconLabel="Back to book details">
            <Link href={`/reading/${book.id}`}>
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold text-foreground">{book.title}</h1>
            <p className="text-xs text-muted-foreground">by {book.author}</p>
          </div>
        </div>

        <div className="hidden items-center gap-2 md:flex">
          <Button
            variant="ghost"
            size="sm"
            onClick={onPrevious}
            disabled={!canGoBack}
          >
            <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
            Prev
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onNext}
            disabled={!canGoForward}
          >
            Next
            <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="flex items-center gap-1">
          <div className="hidden items-center gap-1 md:flex">
            <Button
              variant={fontSize === "sm" ? "secondary" : "ghost"}
              size="icon"
              onClick={() => onFontSizeChange("sm")}
              iconLabel="Small font size"
            >
              <Type className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              variant={fontSize === "base" ? "secondary" : "ghost"}
              size="icon"
              onClick={() => onFontSizeChange("base")}
              iconLabel="Medium font size"
            >
              <Type className="h-5 w-5" aria-hidden="true" />
            </Button>
            <Button
              variant={fontSize === "lg" ? "secondary" : "ghost"}
              size="icon"
              onClick={() => onFontSizeChange("lg")}
              iconLabel="Large font size"
            >
              <Type className="h-6 w-6" aria-hidden="true" />
            </Button>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleFocus}
            iconLabel={focusMode ? "Exit focus mode" : "Enter focus mode"}
          >
            {focusMode ? (
              <EyeOff className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Eye className="h-5 w-5" aria-hidden="true" />
            )}
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={onTogglePanel}
            iconLabel={panelOpen ? "Close side panel" : "Open side panel"}
            className="hidden md:inline-flex"
          >
            {panelOpen ? (
              <PanelRightClose className="h-5 w-5" aria-hidden="true" />
            ) : (
              <PanelRightOpen className="h-5 w-5" aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <Progress value={progressPercent} aria-label={`${progressPercent}% complete`} className="flex-1" />
        <span className="hidden text-xs text-muted-foreground md:inline">
          {progressPercent}%
        </span>
      </div>
    </header>
  );
}
