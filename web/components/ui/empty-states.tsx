import { cn } from "@/lib/utils/cn";
import type { ComponentType, ReactNode } from "react";
import { Button } from "./button";
import { Badge } from "./badge";
import { EmptyState } from "./empty-state";

/**
 * Specialized empty states with contextual illustrations and micro-copy.
 * Each variant has a unique illustration + specific CTA.
 */

interface CustomEmptyStateProps {
  className?: string;
  action?: ReactNode;
  secondary?: ReactNode;
}

// Journal empty state
export function EmptyJournal({ className, action, secondary }: CustomEmptyStateProps) {
  return (
    <EmptyState
      icon={JournalIllustration}
      title="No reflections yet"
      description="Your journal is a private space for what matters. One sentence is enough to start."
      action={action ?? (
        <Button asChild>
          <a href="/journal/today">Open today's entry</a>
        </Button>
      )}
      secondary={secondary}
      className={className}
    />
  );
}

// Tasks empty state
export function EmptyTasks({ className, action, secondary }: CustomEmptyStateProps) {
  return (
    <EmptyState
      icon={TasksIllustration}
      title="No tasks yet"
      description="Capture what needs doing. Orovi will surface the right task at the right time."
      action={action ?? (
        <Button asChild>
          <a href="/capture">Capture a task</a>
        </Button>
      )}
      secondary={secondary}
      className={className}
    />
  );
}

// Focus empty state
export function EmptyFocus({ className, action, secondary }: CustomEmptyStateProps) {
  return (
    <EmptyState
      icon={FocusIllustration}
      title="Ready to focus?"
      description="Pick a task, set a timer, and Orovi will protect your attention. No distractions."
      action={action ?? (
        <Button asChild>
          <a href="/focus/start">Start focus session</a>
        </Button>
      )}
      secondary={secondary}
      className={className}
    />
  );
}

// Notes empty state
export function EmptyNotes({ className, action, secondary }: CustomEmptyStateProps) {
  return (
    <EmptyState
      icon={NotesIllustration}
      title="No notes yet"
      description="Quick thoughts, meeting notes, ideas. They link to tasks and journal automatically."
      action={action ?? (
        <Button asChild>
          <a href="/notes">Create a note</a>
        </Button>
      )}
      secondary={secondary}
      className={className}
    />
  );
}

// Memories empty state
export function EmptyMemories({ className, action, secondary }: CustomEmptyStateProps) {
  return (
    <EmptyState
      icon={MemoriesIllustration}
      title="Nothing remembered yet"
      description="Orovi remembers what you allow. Verify or remove memories anytime in Settings → Memory."
      action={action ?? (
        <Button asChild variant="outline">
          <a href="/settings/memory">Manage memory</a>
        </Button>
      )}
      secondary={secondary}
      className={className}
    />
  );
}

// Projects empty state
export function EmptyProjects({ className, action, secondary }: CustomEmptyStateProps) {
  return (
    <EmptyState
      icon={ProjectsIllustration}
      title="No projects yet"
      description="Group related tasks, notes, and files. Projects give context to your work."
      action={action ?? (
        <Button asChild>
          <a href="/projects/new">Create project</a>
        </Button>
      )}
      secondary={secondary}
      className={className}
    />
  );
}

// Goals empty state
export function EmptyGoals({ className, action, secondary }: CustomEmptyStateProps) {
  return (
    <EmptyState
      icon={GoalsIllustration}
      title="No goals yet"
      description="One meaningful goal is enough. Orovi breaks it into next steps and tracks progress."
      action={action ?? (
        <Button asChild>
          <a href="/goals/new">Set a goal</a>
        </Button>
      )}
      secondary={secondary}
      className={className}
    />
  );
}

// Reading empty state
export function EmptyReading({ className, action, secondary }: CustomEmptyStateProps) {
  return (
    <EmptyState
      icon={ReadingIllustration}
      title="Nothing saved to read"
      description="Save articles, papers, books. Orovi helps you actually read them and remember key points."
      action={action ?? (
        <Button asChild>
          <a href="/reading/new">Add to reading list</a>
        </Button>
      )}
      secondary={secondary}
      className={className}
    />
  );
}

// Generic empty state with custom illustration
export function EmptyStateCustom({
  illustration,
  title,
  description,
  action,
  secondary,
  className,
}: CustomEmptyStateProps & { illustration: ReactNode; title: string; description: string }) {
  return (
    <EmptyState
      icon={() => <div className="h-14 w-14">{illustration}</div>}
      title={title}
      description={description}
      action={action}
      secondary={secondary}
      className={className}
    />
  );
}

// Illustration components (simple SVG icons with subtle animation)
function JournalIllustration({ className }: { className?: string }) {
  return (
    <svg className={cn("h-14 w-14 text-muted-foreground/50", className)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
      <path d="M17 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8l-4-4z" />
      <path d="M9 9h6" />
      <path d="M9 13h4" />
      <path d="M9 17h2" />
    </svg>
  );
}

function TasksIllustration({ className }: { className?: string }) {
  return (
    <svg className={cn("h-14 w-14 text-muted-foreground/50", className)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
      <path d="M9 11l3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  );
}

function FocusIllustration({ className }: { className?: string }) {
  return (
    <svg className={cn("h-14 w-14 text-muted-foreground/50", className)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </svg>
  );
}

function NotesIllustration({ className }: { className?: string }) {
  return (
    <svg className={cn("h-14 w-14 text-muted-foreground/50", className)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <line x1="10" y1="9" x2="8" y2="9" />
    </svg>
  );
}

function MemoriesIllustration({ className }: { className?: string }) {
  return (
    <svg className={cn("h-14 w-14 text-muted-foreground/50", className)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" />
      <path d="M5 12.5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-2" />
      <path d="M12 17v.01" />
    </svg>
  );
}

function ProjectsIllustration({ className }: { className?: string }) {
  return (
    <svg className={cn("h-14 w-14 text-muted-foreground/50", className)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  );
}

function GoalsIllustration({ className }: { className?: string }) {
  return (
    <svg className={cn("h-14 w-14 text-muted-foreground/50", className)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
      <path d="M12 2L2 7l10 5 10-5-10-5z" />
      <path d="M2 17l10 5 10-5" />
      <path d="M2 12l10 5 10-5" />
    </svg>
  );
}

function ReadingIllustration({ className }: { className?: string }) {
  return (
    <svg className={cn("h-14 w-14 text-muted-foreground/50", className)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      <path d="M8 11h8" />
      <path d="M8 14h5" />
    </svg>
  );
}

// Export all empty states as a map for easy lookup
export const EMPTY_STATE_VARIANTS: Record<string, ComponentType<CustomEmptyStateProps>> = {
  journal: EmptyJournal,
  tasks: EmptyTasks,
  focus: EmptyFocus,
  notes: EmptyNotes,
  memories: EmptyMemories,
  projects: EmptyProjects,
  goals: EmptyGoals,
  reading: EmptyReading,
};

export function getEmptyState(variant: keyof typeof EMPTY_STATE_VARIANTS) {
  return EMPTY_STATE_VARIANTS[variant] || EmptyJournal;
}
