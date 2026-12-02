"use client";

import { MessageSquarePlus, MoreHorizontal, Pencil, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useRef, useState, type RefObject } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ApiErrorState } from "@/components/ui/error-states";
import { Input } from "@/components/ui/input";
import { SkeletonList } from "@/components/ui/loading-states";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  useConversations,
  useDeleteConversation,
  useRenameConversation,
} from "@/hooks/use-ai-chat";
import { cn } from "@/lib/utils/cn";
import { formatRelative } from "@/lib/utils/date";

export interface ChatSidebarProps {
  className?: string;
  /** Ref forwarded to the search input for keyboard shortcut focus. */
  searchInputRef?: RefObject<HTMLInputElement>;
}

/**
 * `<ChatSidebar>` — conversation list for the chat workspace.
 *
 * Renders a scrollable, searchable list of recent conversations,
 * highlights the active conversation, and provides per-conversation
 * actions (rename / delete). Search is currently client-side against
 * the loaded recent list; a backend search endpoint is tracked in
 * B-29.
 */
export function ChatSidebar({ className, searchInputRef }: ChatSidebarProps) {
  const { data: conversations, isLoading, error, refetch } = useConversations();
  const pathname = usePathname();
  const localSearchRef = useRef<HTMLInputElement>(null);
  const searchRef = searchInputRef ?? localSearchRef;
  const [query, setQuery] = useState("");

  const filteredConversations = useMemo(() => {
    if (!conversations) return [];
    if (!query.trim()) return conversations;
    const lower = query.toLowerCase();
    return conversations.filter(
      (conversation) =>
        (conversation.title ?? "New conversation").toLowerCase().includes(lower) ||
        conversation.id.toLowerCase().includes(lower),
    );
  }, [conversations, query]);

  return (
    <aside
      className={cn(
        "flex w-full flex-col border-r border-border bg-card md:w-72 lg:w-80",
        className,
      )}
      aria-label="Conversations"
    >
      <div className="flex items-center justify-between border-b border-border p-4">
        <h2 className="text-lg font-semibold text-foreground">Chat</h2>
        <Button asChild size="sm">
          <Link href="/chat">
            <MessageSquarePlus className="mr-2 h-4 w-4" aria-hidden="true" />
            New chat
          </Link>
        </Button>
      </div>

      <div className="space-y-2 border-b border-border p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={searchRef}
            type="search"
            placeholder="Search recent chats"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-9"
            aria-label="Search recent conversations"
          />
          {query ? (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
              {filteredConversations.length}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        {isLoading ? (
          <div className="p-2">
            <SkeletonList rows={5} />
          </div>
        ) : error ? (
          <div className="p-2">
            <ApiErrorState error={error} onRetry={refetch} />
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="p-4 text-sm text-muted-foreground">
            {query.trim() ? "No chats match your search." : "No conversations yet. Start a new chat to begin."}
          </div>
        ) : (
          <ScrollArea className="h-full">
            <nav aria-label="Conversations" className="p-2">
              <ul className="space-y-1">
                {filteredConversations.map((conversation) => (
                  <ConversationItem
                    key={conversation.id}
                    conversation={conversation}
                    isActive={pathname === `/chat/${conversation.id}`}
                  />
                ))}
              </ul>
            </nav>
          </ScrollArea>
        )}
      </div>
    </aside>
  );
}

interface ConversationItemProps {
  conversation: {
    id: string;
    title: string | null;
    updated_at: string | null;
  };
  isActive: boolean;
}

function ConversationItem({ conversation, isActive }: ConversationItemProps) {
  const router = useRouter();
  const [isRenaming, setIsRenaming] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [newTitle, setNewTitle] = useState(conversation.title ?? "");
  const { mutate: rename, isPending: isRenamingPending } = useRenameConversation();
  const { mutate: deleteConversation, isPending: isDeletingPending } = useDeleteConversation();

  const handleRename = () => {
    const trimmed = newTitle.trim();
    if (!trimmed) {
      setIsRenaming(false);
      setNewTitle(conversation.title ?? "");
      return;
    }
    rename(
      { id: conversation.id, title: trimmed },
      {
        onSuccess: () => {
          setIsRenaming(false);
        },
      },
    );
  };

  const handleDelete = () => {
    deleteConversation(
      { id: conversation.id },
      {
        onSuccess: () => {
          setIsDeleteOpen(false);
          if (isActive) {
            router.push("/chat");
          }
        },
      },
    );
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleRename();
    } else if (event.key === "Escape") {
      setIsRenaming(false);
      setNewTitle(conversation.title ?? "");
    }
  };

  return (
    <li className="group">
      <div
        className={cn(
          "flex items-center justify-between gap-1 rounded-md px-3 py-2 transition-colors",
          isActive
            ? "bg-accent text-accent-foreground"
            : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
        )}
      >
        {isRenaming ? (
          <Input
            value={newTitle}
            onChange={(event) => setNewTitle(event.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={handleRename}
            disabled={isRenamingPending}
            autoFocus
            className="h-8 text-sm"
            aria-label="Rename conversation"
          />
        ) : (
          <Link
            href={`/chat/${conversation.id}`}
            aria-current={isActive ? "page" : undefined}
            className="flex min-w-0 flex-1 items-center justify-between gap-2"
          >
            <span className="truncate text-sm font-medium">
              {conversation.title ?? "New conversation"}
            </span>
            {conversation.updated_at ? (
              <span className="shrink-0 text-xs text-muted-foreground">
                {formatRelative(conversation.updated_at)}
              </span>
            ) : null}
          </Link>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-11 w-11 opacity-100 focus:opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
              iconLabel="Conversation actions"
              onClick={(event) => event.stopPropagation()}
            >
              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onClick={() => {
                setNewTitle(conversation.title ?? "");
                setIsRenaming(true);
              }}
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Rename
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => setIsDeleteOpen(true)}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Delete conversation</DialogTitle>
            <DialogDescription>
              This will permanently remove the conversation. This action cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeletingPending}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </li>
  );
}
