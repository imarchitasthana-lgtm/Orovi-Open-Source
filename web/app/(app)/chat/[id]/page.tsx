"use client";

import { useParams } from "next/navigation";

import { ChatConversationView } from "@/app/chat/components/chat-conversation-view";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { isValidUuid } from "@/lib/utils/id";
import Link from "next/link";

/**
 * `/chat/[id]` — active conversation page.
 *
 * Guards the dynamic segment, falling back to a loading-like state
 * while Next.js resolves the route. Invalid ids are rendered as a
 * conversation-not-found error by `ChatConversationView` via the
 * backend's 404 response.
 */
export default function ChatDetailPage() {
  const params = useParams();
  const rawId = typeof params.id === "string" ? params.id : "";

  if (!isValidUuid(rawId)) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <EmptyState
          title="Conversation not found"
          description="The link you followed doesn't point to a valid conversation."
          action={
            <Button asChild>
              <Link href="/chat">Start a new chat</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return <ChatConversationView conversationId={rawId} />;
}
