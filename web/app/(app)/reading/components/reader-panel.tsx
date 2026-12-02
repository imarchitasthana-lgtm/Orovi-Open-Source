"use client";

import { Bookmark, Highlighter, Lightbulb, NotebookPen, X } from "lucide-react";
import type { ComponentType } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { BookContent } from "@/lib/api/reading-content";
import { cn } from "@/lib/utils/cn";

export interface ReaderPanelProps {
  content: BookContent;
  activeIndex: number;
  onChapterSelect: (index: number) => void;
  onClose: () => void;
}

/**
 * `<ReaderPanel>` — right-side knowledge and navigation panel.
 *
 * Provides a table of contents plus placeholder sections for future
 * backend-powered features (bookmarks, notes, highlights, AI insights).
 * The panel is fully collapsible and scrollable.
 */
export function ReaderPanel({
  content,
  activeIndex,
  onChapterSelect,
  onClose,
}: ReaderPanelProps) {
  return (
    <aside
      className="hidden w-80 shrink-0 flex-col border-l border-border bg-card md:flex"
      aria-label="Reader side panel"
    >
      <Tabs defaultValue="contents" className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <TabsList variant="bar">
            <TabsTrigger value="contents">Contents</TabsTrigger>
            <TabsTrigger value="bookmarks">Bookmarks</TabsTrigger>
            <TabsTrigger value="notes">Notes</TabsTrigger>
            <TabsTrigger value="highlights">Highlights</TabsTrigger>
            <TabsTrigger value="insights">AI</TabsTrigger>
          </TabsList>
          <Button variant="ghost" size="icon" onClick={onClose} iconLabel="Close panel">
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="min-h-0 flex-1">
          <TabsContent value="contents" className="h-full">
            <ScrollArea className="h-full">
              <nav className="p-4" aria-label="Table of contents">
                <ol className="space-y-1">
                  {content.chapters.map((chapter, index) => {
                    const isActive = index === activeIndex;
                    return (
                      <li key={chapter.id}>
                        <button
                          type="button"
                          onClick={() => onChapterSelect(index)}
                          className={cn(
                            "w-full rounded-md px-3 py-2 text-left text-sm transition-colors",
                            isActive
                              ? "bg-primary/10 font-medium text-primary"
                              : "text-muted-foreground hover:bg-accent hover:text-foreground",
                          )}
                          aria-current={isActive ? "true" : undefined}
                        >
                          <span className="block truncate">{chapter.title}</span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </nav>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="bookmarks" className="h-full p-4">
            <PlaceholderCard
              icon={Bookmark}
              title="Bookmarks"
              description="Your saved places will appear here once the backend supports bookmarks."
            />
          </TabsContent>

          <TabsContent value="notes" className="h-full p-4">
            <PlaceholderCard
              icon={NotebookPen}
              title="Notes"
              description="Jot down ideas and connect them to your journal."
            />
          </TabsContent>

          <TabsContent value="highlights" className="h-full p-4">
            <PlaceholderCard
              icon={Highlighter}
              title="Highlights"
              description="Save passages and see them here."
            />
          </TabsContent>

          <TabsContent value="insights" className="h-full p-4">
            <PlaceholderCard
              icon={Lightbulb}
              title="AI Insights"
              description="Summaries, key concepts, and connections."
            />
          </TabsContent>
        </div>
      </Tabs>
    </aside>
  );
}

interface PlaceholderCardProps {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description: string;
}

function PlaceholderCard({ icon: Icon, title, description }: PlaceholderCardProps) {
  return (
    <Card className="h-full border-dashed">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Icon className="h-4 w-4" aria-hidden="true" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}
