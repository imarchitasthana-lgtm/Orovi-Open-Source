"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { useGlobalUI } from "@/components/providers/global-ui-provider";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { useDebounce } from "@/hooks/use-debounce";
import { useRecentSearches, useSearch } from "@/hooks/use-search";
import {
  usePinnedResults,
  useSearchHistory,
  useRecentCommands,
} from "@/hooks/use-search-collections";
import {
  aiCommands,
  defaultQuickActions,
  type QuickAction,
  type SearchHit,
} from "@/lib/api/search";
import {
  Command,
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandLoading,
  CommandSeparator,
} from "@/components/ui/command";
import { PreviewPanel, type PreviewItem } from "@/components/ui/preview-panel";
import { SearchResultItem, searchIconMap } from "@/components/ui/search-result";
import { Spinner } from "@/components/ui/spinner";
import { EmptyState } from "@/components/ui/empty-state";
import { Search, Clock, ArrowRight, Zap, Pin, History } from "lucide-react";

type SelectableItem = SearchHit | QuickAction;

function isQuickAction(item: SelectableItem): item is QuickAction {
  return "label" in item && !("category" in item);
}

function itemValue(item: SelectableItem): string {
  return isQuickAction(item) ? `cmd-${item.id}` : item.id;
}

function itemPreview(item: SelectableItem): PreviewItem {
  if (isQuickAction(item)) return item;
  return item;
}

/**
 * Global universal search / command palette.
 *
 * Open with `Cmd+K` (macOS) or `Ctrl+K` (Linux/Windows).
 *
 * - Empty query surfaces Quick Actions, Pinned, Frequent, Recent,
 *   History, and a Favorites placeholder.
 * - Typed queries hit the backend-shaped global search API and return
 *   categorized results.
 * - The right-hand preview panel shows metadata for the active item.
 * - Built on `cmdk` for roving focus, filtering, and keyboard
 *   navigation; the backend owns ranking.
 */
export function CommandPalette() {
  const { isCommandPaletteOpen, openCommandPalette, closeCommandPalette } = useGlobalUI();
  const router = useRouter();

  useHotkeys([["mod+k", openCommandPalette]], true, { allowInInput: true });

  const [query, setQuery] = useState("");
  const [activeValue, setActiveValue] = useState<string>("");
  const debouncedQuery = useDebounce(query, 150);
  const { data, isLoading, isError } = useSearch(debouncedQuery);
  const { recent, addRecentSearch, clearRecentSearches } = useRecentSearches();
  const { history, addToHistory, clearHistory } = useSearchHistory();
  const { pinned } = usePinnedResults();
  const { commands, addCommand, clearCommands } = useRecentCommands();

  useEffect(() => {
    if (!isCommandPaletteOpen) {
      setQuery("");
      setActiveValue("");
    }
  }, [isCommandPaletteOpen]);

  const selectableItems = useMemo<SelectableItem[]>(() => {
    if (debouncedQuery.length > 0) {
      return (data?.groups ?? []).flatMap((group) => group.items);
    }
    return [...aiCommands, ...defaultQuickActions, ...pinned, ...recent, ...commands, ...history];
  }, [debouncedQuery, data, pinned, recent, commands, history]);

  const activeItem = useMemo<PreviewItem | null>(() => {
    if (!activeValue) return null;
    const found = selectableItems.find((item) => itemValue(item) === activeValue);
    return found ? itemPreview(found) : null;
  }, [activeValue, selectableItems]);

  // Keep the active item pointing at a valid selectable item. If the
  // current value disappears (e.g., the user cleared a section), default
  // to the first available item so the preview panel always has context.
  useEffect(() => {
    setActiveValue((prev) => {
      if (selectableItems.some((item) => itemValue(item) === prev)) return prev;
      return selectableItems.length ? itemValue(selectableItems[0]!) : "";
    });
  }, [selectableItems]);

  const handleSelect = (item: SelectableItem) => {
    if (isQuickAction(item)) {
      addCommand(item);
      closeCommandPalette();
      router.push(item.href);
      return;
    }
    addRecentSearch(item);
    addToHistory(item);
    closeCommandPalette();
    router.push(item.href);
  };

  const hasResults = (data?.groups ?? []).length > 0;
  const emptyQuery = debouncedQuery.length === 0;

  return (
    <CommandDialog
      open={isCommandPaletteOpen}
      onOpenChange={(open) => (open ? openCommandPalette() : closeCommandPalette())}
      title="Search and navigation"
    >
      <Command
        value={activeValue}
        onValueChange={setActiveValue}
        shouldFilter={false}
        className="flex h-full w-full flex-col overflow-hidden rounded-md bg-popover text-popover-foreground"
      >
        <CommandInput
          value={query}
          onValueChange={setQuery}
          placeholder="Search anything…"
          aria-label="Search"
        />

        <div className="flex min-h-0 flex-1">
          <CommandList className="flex-1">
            {isLoading ? (
              <CommandLoading>
                <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
                  <Spinner size="sm" label="Searching" />
                  Searching…
                </div>
              </CommandLoading>
            ) : null}

            {!isLoading && !emptyQuery && hasResults
              ? data?.groups.map((group) => (
                  <CommandGroup key={group.category} heading={group.category}>
                    {group.items.map((hit) => (
                      <CommandItem
                        key={itemValue(hit)}
                        value={itemValue(hit)}
                        onSelect={() => handleSelect(hit)}
                      >
                        <SearchResultItem hit={hit} />
                      </CommandItem>
                    ))}
                  </CommandGroup>
                ))
              : null}

            {!isLoading && !emptyQuery && !hasResults && !isError ? (
              <div className="py-6">
                <EmptyState
                  icon={Search}
                  title="No results found"
                  description={`We couldn't find anything matching “${debouncedQuery}”.`}
                />
              </div>
            ) : null}

            {isError ? (
              <div className="p-4">
                <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
                  Search is unavailable right now. Try again in a moment.
                </div>
              </div>
            ) : null}

            {emptyQuery ? (
              <>
                <CommandGroup heading="AI commands">
                  {aiCommands.map((cmd) => (
                    <CommandItem
                      key={itemValue(cmd)}
                      value={itemValue(cmd)}
                      onSelect={() => handleSelect(cmd)}
                    >
                      <div className="flex w-full items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                          <QuickActionIcon name={cmd.icon} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-foreground">{cmd.label}</p>
                          {cmd.shortcut ? (
                            <p className="text-xs text-muted-foreground">{cmd.shortcut}</p>
                          ) : null}
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>

                <CommandSeparator />

                <CommandGroup heading="Quick actions">
                  {defaultQuickActions.map((action) => (
                    <CommandItem
                      key={itemValue(action)}
                      value={itemValue(action)}
                      onSelect={() => handleSelect(action)}
                    >
                      <div className="flex w-full items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                          <QuickActionIcon name={action.icon} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-foreground">{action.label}</p>
                          {action.shortcut ? (
                            <p className="text-xs text-muted-foreground">{action.shortcut}</p>
                          ) : null}
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>

                {pinned.length > 0 ? (
                  <>
                    <CommandSeparator />
                    <CommandGroup heading="Pinned">
                      {pinned.map((hit) => (
                        <CommandItem
                          key={itemValue(hit)}
                          value={itemValue(hit)}
                          onSelect={() => handleSelect(hit)}
                        >
                          <div className="flex w-full items-start gap-3">
                            <Pin className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                            <SearchResultItem hit={hit} />
                          </div>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </>
                ) : null}

                {recent.length > 0 ? (
                  <>
                    <CommandSeparator />
                    <CommandGroup heading="Recent">
                      {recent.map((hit) => (
                        <CommandItem
                          key={itemValue(hit)}
                          value={itemValue(hit)}
                          onSelect={() => handleSelect(hit)}
                        >
                          <div className="flex w-full items-start gap-3">
                            <Clock className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                            <SearchResultItem hit={hit} />
                          </div>
                        </CommandItem>
                      ))}
                      <CommandItem value="recent-clear" onSelect={clearRecentSearches}>
                        <span className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">
                          Clear recent
                        </span>
                      </CommandItem>
                    </CommandGroup>
                  </>
                ) : null}

                {commands.length > 0 ? (
                  <>
                    <CommandSeparator />
                    <CommandGroup heading="Recent commands">
                      {commands.map((cmd) => (
                        <CommandItem
                          key={itemValue(cmd)}
                          value={itemValue(cmd)}
                          onSelect={() => handleSelect(cmd)}
                        >
                          <div className="flex w-full items-center gap-3">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                              <QuickActionIcon name={cmd.icon} />
                            </div>
                            <span className="text-sm font-medium text-foreground">{cmd.label}</span>
                          </div>
                        </CommandItem>
                      ))}
                      <CommandItem value="commands-clear" onSelect={clearCommands}>
                        <span className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">
                          Clear commands
                        </span>
                      </CommandItem>
                    </CommandGroup>
                  </>
                ) : null}

                {history.length > 0 ? (
                  <>
                    <CommandSeparator />
                    <CommandGroup heading="History">
                      {history.map((hit) => (
                        <CommandItem
                          key={itemValue(hit)}
                          value={itemValue(hit)}
                          onSelect={() => handleSelect(hit)}
                        >
                          <div className="flex w-full items-start gap-3">
                            <History className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                            <SearchResultItem hit={hit} />
                          </div>
                        </CommandItem>
                      ))}
                      <CommandItem value="history-clear" onSelect={clearHistory}>
                        <span className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">
                          Clear history
                        </span>
                      </CommandItem>
                    </CommandGroup>
                  </>
                ) : null}

                <>
                  <CommandSeparator />
                  <div className="px-4 py-4 text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">Favorites</span> — coming soon. Star items to see them here.
                  </div>
                </>
              </>
            ) : null}
          </CommandList>

          <PreviewPanel
            item={activeItem}
            onNavigate={(href) => {
              closeCommandPalette();
              router.push(href);
            }}
          />
        </div>

        <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
          <span className="sr-only">
            Use Up and Down arrows to navigate, Enter to select, Escape to close,
            Home and End to jump to the first or last item.
          </span>
          <div className="flex items-center gap-3" aria-hidden="true">
            <KeyHint keys="↑↓" label="Navigate" />
            <KeyHint keys="↵" label="Select" />
            <KeyHint keys="esc" label="Close" />
            <span className="hidden lg:inline">
              <KeyHint keys="home/end" label="Jump" />
            </span>
          </div>
          <span className="hidden sm:inline">
            {!emptyQuery && !isLoading && hasResults
              ? `${data?.total ?? 0} result${(data?.total ?? 0) === 1 ? "" : "s"}`
              : "Universal search"}
          </span>
        </div>
      </Command>
    </CommandDialog>
  );
}

function KeyHint({ keys, label }: { keys: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
        {keys}
      </kbd>
      <span>{label}</span>
    </span>
  );
}

function QuickActionIcon({ name }: { name?: string }) {
  if (!name) return <Zap className="h-4 w-4" aria-hidden="true" />;
  const Icon = searchIconMap[name];
  if (!Icon) return <Zap className="h-4 w-4" aria-hidden="true" />;
  return <Icon className="h-4 w-4" aria-hidden="true" />;
}
