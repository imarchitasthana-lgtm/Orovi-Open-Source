import Link from "next/link";
import { ArrowRight, Shield } from "lucide-react";

import Card from "./_card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import type { TrustCenterHomeView } from "@/lib/trust/types";

import { cn } from "@/lib/utils/cn";

/**
 * Trust Center hero — the elevated headline + summary stat row.
 * It must answer "what does Orovi know?" in one beat so the rest
 * of the page can focus on controls. The hero is intentionally
 * calm, never celebratory.
 */
export function PrivacyHero({
  view,
  className,
}: {
  view: TrustCenterHomeView;
  className?: string;
}) {
  const { summary } = view;
  return (
    <Card
      className={cn(
        "relative overflow-hidden p-8 md:p-10",
        "bg-gradient-to-br from-card via-card to-card/80",
        "border-border/40 shadow-elevation3",
        className,
      )}
    >
      <Card.Header className="p-0 flex-row items-center justify-between">
        <Badge variant="default" className="px-3 py-1">
          <Shield className="mr-1.5 h-3.5 w-3.5" />
          Privacy Center
        </Badge>
        <Badge variant="outline" className="px-3 py-1">
          Trust by design
        </Badge>
      </Card.Header>
      <Card.Title className="mt-6 max-w-2xl text-3xl font-semibold leading-tight tracking-tight md:text-4xl">
        Your data is yours.
      </Card.Title>
      <Card.Description className="mt-3 max-w-2xl text-base text-muted-foreground">
        Orovi keeps what you make with it locally or in an encrypted
        cloud. Every memory is yours to see, edit, export, or
        delete — no one will quietly write anything about you.
      </Card.Description>
      <Card.Content className="mt-6 grid grid-cols-2 gap-4 p-0 sm:grid-cols-4">
        <Stat
          label="AI memories"
          value={`${summary.total_ai_memories}`}
          tone="primary"
        />
        <Stat
          label="Total storage"
          value={summary.total_storage_label}
          tone="neutral"
        />
        <Stat
          label="Active connections"
          value={`${summary.active_connections}`}
          tone="warning"
        />
        <Stat
          label="Encrypted"
          value={
            summary.encrypted_categories >= 8
              ? "Everywhere"
              : `${summary.encrypted_categories} of 8 categories`
          }
          tone="success"
        />
      </Card.Content>
      <Card.Footer className="mt-6 flex flex-wrap items-center gap-3 p-0">
        <Button asChild variant="default" size="lg" className="px-6">
          <Link href="/privacy/export" className="inline-flex items-center gap-2">
            Export your data
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
        <Button asChild variant="ghost" size="lg" className="px-6">
          <Link href="/privacy/security">Security log</Link>
        </Button>
      </Card.Footer>
    </Card>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "primary" | "neutral" | "warning" | "success";
}) {
  const toneClass = {
    primary: "text-primary",
    neutral: "text-foreground",
    warning: "text-warning",
    success: "text-success",
  } as const;
  return (
    <div className="rounded-lg border border-border/40 bg-card/40 p-3 text-center">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p
        className={cn(
          "mt-1 text-xl font-semibold tabular-nums",
          toneClass[tone],
        )}
      >
        {value}
      </p>
    </div>
  );
}
