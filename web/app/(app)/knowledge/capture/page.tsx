"use client";

import Link from "next/link";
import { ArrowLeft, BookOpenText } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Container, Section, Stack } from "@/components/layout";

/**
 * `/knowledge/capture` — reserved stub.
 *
 * The full multi-step capture flow ships in a follow-on turn.
 * Until the API + UI land, this route renders a calm coming-soon
 * surface so the dashboard's three CTAs (header, EmptyState,
 * rhythm-fallthrough) never 404.
 */

export default function KnowledgeCapturePage() {
  return (
    <Container>
      <Section density="comfortable">
        <Stack gap="lg">
          <PageHeader
            title="Capture"
            description="A focused entry into what you're learning right now."
            action={
              <Button asChild variant="ghost" size="sm">
                <Link href="/knowledge">
                  <ArrowLeft aria-hidden="true" className="mr-1 h-4 w-4" />
                  Back to knowledge
                </Link>
              </Button>
            }
          />
          <EmptyState
            icon={BookOpenText}
            title="Capture is on its way"
            description="The full capture flow — quick notes, web clips, voice, document imports — ships next. For now, jot a thought and tag it well."
            action={
              <Button asChild>
                <Link href="/knowledge">Back to dashboard</Link>
              </Button>
            }
            secondary={
              <span className="text-xs">
                Day-one note: every great knowledge base starts with one sentence.
              </span>
            }
          />
        </Stack>
      </Section>
    </Container>
  );
}
