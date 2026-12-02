"use client";

import Link from "next/link";
import Card from "./_card";
import { Button } from "@/components/ui/button";
import type { TaskLite } from "@/lib/focus/types";

export function AISidekickPanel({
  enabled,
  onToggle,
}: {
  task: TaskLite | null;
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <Card className="p-4">
      <Card.Header className="flex-row items-center justify-between p-0">
        <span className="text-sm font-medium">AI sidekick</span>
        <Button variant="ghost" size="sm" onClick={onToggle}>
          {enabled ? "Hide" : "Open"}
        </Button>
      </Card.Header>
      {enabled ? (
        <div className="mt-3 space-y-3">
          <p className="text-sm text-muted-foreground">
            AI replies are not available inside a focus session yet. Use Chat to ask Orovi a
            question.
          </p>
          <Link href="/chat" className="text-sm text-primary underline">
            Open AI chat
          </Link>
        </div>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">Open to see available AI help.</p>
      )}
    </Card>
  );
}
