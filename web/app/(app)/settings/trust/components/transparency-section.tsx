"use client";

import { useEffect, useState } from "react";
import { BookOpen, Goal, Lightbulb, Projector, Repeat, Sparkles, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import type { KnownItem } from "@/lib/api/privacy";
import { getKnownItems, removeKnownItem } from "@/lib/api/privacy";

import { SettingsCard } from "../../components/settings-card";

const categoryIcons: Record<KnownItem["category"], React.ReactNode> = {
  goal: <Goal className="h-5 w-5" aria-hidden="true" />,
  project: <Projector className="h-5 w-5" aria-hidden="true" />,
  book: <BookOpen className="h-5 w-5" aria-hidden="true" />,
  preference: <Lightbulb className="h-5 w-5" aria-hidden="true" />,
  routine: <Repeat className="h-5 w-5" aria-hidden="true" />,
  context: <Sparkles className="h-5 w-5" aria-hidden="true" />,
};

const categoryLabels: Record<KnownItem["category"], string> = {
  goal: "Goal",
  project: "Project",
  book: "Book",
  preference: "Preference",
  routine: "Routine",
  context: "Context",
};

/**
 * What Orovi Knows section.
 *
 * Surfaces concrete examples of data the AI uses to personalize
 * responses, with an explanation of why each item matters and a
 * way to remove it.
 */
export function TransparencySection() {
  const [items, setItems] = useState<KnownItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getKnownItems().then((data) => {
      if (!cancelled) {
        setItems(data);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRemove = async (id: string) => {
    await removeKnownItem(id);
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading transparency snapshot...</p>;
  }

  return (
    <div className="space-y-6">
      <SettingsCard
        title="What Orovi Knows"
        description="These are the things Orovi currently uses to personalize the AI. You can remove any item."
      >
        {items.length === 0 ? (
          <EmptyState
            title="Nothing to show"
            description="Orovi does not currently have any active context about you."
            icon={Sparkles}
          />
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-3 rounded-md border border-border/50 p-4 transition-colors hover:bg-accent/20 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-md bg-secondary p-2 text-muted-foreground">
                    {categoryIcons[item.category]}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-foreground">{item.title}</p>
                      <span className="text-xs text-muted-foreground">
                        {categoryLabels[item.category]} · {item.source}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">{item.description}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      <span className="font-medium">Why it matters:</span> {item.why_it_matters}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRemove(item.id)}
                  aria-label={`Remove ${item.title}`}
                >
                  <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
      </SettingsCard>

      <SettingsCard
        title="Why transparency matters"
        description="Orovi only knows what it needs to help you."
      >
        <p className="text-sm text-muted-foreground">
          Every item above is shown to you because it can influence an AI response. If something
          feels wrong, outdated, or simply too personal, you can remove it. The AI will still work;
          it will just know less about you.
        </p>
      </SettingsCard>
    </div>
  );
}
