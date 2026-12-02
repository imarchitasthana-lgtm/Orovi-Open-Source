"use client";

import { MessageSquare } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { ChatSidebar } from "@/app/chat/components/chat-sidebar";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useHotkeys } from "@/hooks/use-hotkeys";

interface ChatLayoutProps {
  children: ReactNode;
}

/**
 * Chat workspace layout.
 *
 * - md+ : conversation list sits beside the active conversation; both
 *   panes scroll independently inside a viewport-height frame
 *   (100dvh minus the topbar and the shell's vertical padding), so
 *   the composer stays pinned while history scrolls.
 * - phone: the list moves into a slide-in drawer behind a slim "Chats"
 *   strip, so the conversation itself owns the full screen width and
 *   stays short instead of stacking under the list.
 *
 * Keyboard shortcuts:
 *   - Mod+Shift+O — start a new chat
 *   - Mod+Shift+F — focus the sidebar search input
 */
export default function ChatLayout({ children }: ChatLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [isListOpen, setIsListOpen] = useState(false);

  // Picking a conversation inside the phone drawer should dismiss it.
  useEffect(() => {
    setIsListOpen(false);
  }, [pathname]);

  useHotkeys(
    [
      [
        "mod+shift+o",
        () => {
          router.push("/chat");
        },
      ],
      [
        "mod+shift+f",
        () => {
          searchInputRef.current?.focus();
        },
      ],
    ],
    true,
    { allowInInput: false },
  );

  return (
    <div className="flex flex-1 flex-col md:h-[calc(100dvh-8rem)] md:min-h-0 md:overflow-hidden">
      {/* Mobile-only strip: opens the conversation drawer. */}
      <div className="flex items-center border-b border-border bg-card px-2 py-1.5 md:hidden">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="gap-2 text-muted-foreground"
          onClick={() => setIsListOpen(true)}
          aria-expanded={isListOpen}
        >
          <MessageSquare aria-hidden="true" className="h-4 w-4" />
          Chats
        </Button>
      </div>

      <div className="flex min-h-0 flex-1">
        <ChatSidebar
          searchInputRef={searchInputRef}
          className="hidden h-full shrink-0 md:flex"
        />
        <main className="min-w-0 flex-1 md:overflow-hidden">{children}</main>

        {/* Conversation drawer — phones only. */}
        <Sheet open={isListOpen} onOpenChange={setIsListOpen}>
          <SheetContent side="left" className="w-auto p-0">
            <ChatSidebar className="h-full" />
          </SheetContent>
        </Sheet>
      </div>
    </div>
  );
}
