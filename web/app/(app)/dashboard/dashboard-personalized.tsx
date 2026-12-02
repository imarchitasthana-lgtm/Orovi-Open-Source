"use client";

import * as React from "react";
import Link from "next/link";
import { LayoutGrid } from "lucide-react";

import { useDeviceProfile } from "@/hooks/use-device-profile";
import { useDashboardState } from "@/hooks/use-dashboard-state";
import { useDashboardDrag } from "@/hooks/use-dashboard-drag";
import { useInteractionLog } from "@/hooks/use-interaction-log";
import { useOutboxDrain } from "@/hooks/use-outbox-drain";
import { useSyncDashboard } from "@/hooks/use-sync-dashboard";
import { Container, Section, Stack } from "@/components/layout";
import { DashboardGreeting } from "./components/dashboard-greeting";
import { useTasks } from "@/hooks/use-dashboard";
import { useJournalRecent } from "@/hooks/use-journal";
import { useBooks } from "@/hooks/use-reading";
import { WidgetError } from "@/components/ui/widget-error";
import { EmptyDashboard } from "./components/empty-dashboard";
import { DashboardBriefingWidget } from "@/components/dashboard/dashboard-briefing-widget";
import { useAuth } from "@/components/providers/auth-provider";
import type { DeviceSurfaceProfile } from "@/lib/responsive/types";

import { WorkspaceTabs } from "@/components/dashboard/workspace-tabs";
import { WidgetToolbar } from "@/components/dashboard/widget-toolbar";
import { WidgetGrid } from "@/components/dashboard/widget-grid";
import { SmartAddSuggestion } from "@/components/dashboard/smart-add-suggestion";
import { EmptyWorkspaceState } from "@/components/dashboard/empty-workspace-state";
import { SmartAdaptationBanner } from "@/components/dashboard/smart-adaptation-banner";
import { columnsFor, columnsForSize, SIZE_TO_ROWS } from "@/lib/widgets/grid";
import { getWidgetRenderer } from "@/components/dashboard/widgets";
import type { WidgetInstance } from "@/lib/widgets/types";

/**
 * `<DashboardPersonalized>` — widget-driven dashboard client.
 *
 * The Mission Control surface is now a widget-driven grid, not a
 * hard-coded section list. Each user can reorder, resize, hide,
 * pin, and add new widgets, plus switch between named workspaces
 * ("Today", "Deep work", "Study", etc.).
 *
 * Composition order:
 *   1. Personalized greeting (kept from prior redesign — proven copy).
 *   2. Workspace tabs (existing dashboards the user has created).
 *   3. Toolbar (workspace name + AI suggest + widget add + edit-mode).
 *   4. Widget grid (responsive: 12 / 8 / 6 / 4 columns).
 *
 * Empty path: if the active workspace has zero widgets, the
 * "Build your perfect Orovi workspace" empty state takes over.
 */

export function DashboardPersonalized() {
  const { principal } = useAuth();
  const device = useDeviceProfile();
  const tasksQuery = useTasks();
  const journalRecentQuery = useJournalRecent(7);
  const booksQuery = useBooks();

  const { state, activeWorkspace, helpers } = useDashboardState();
  const interactionLog = useInteractionLog();
  const recordInteraction = interactionLog.record;
  const syncDash = useSyncDashboard(state, { enabled: false });
  // Drain worker co-mounted against the SAME outbox instance that
  // `useSyncDashboard` uses internally, so the two never disagree
  // about which entries are pending. The hook fires automatically
  // on online regain, on entries-change, and on a 30s safety poll.
  useOutboxDrain(syncDash.outbox, { enabled: true });
  const [adaptationDismissed, setAdaptationDismissed] = React.useState(false);

  // Phase-B: when the user opens a widget for the first time today,
  // record the interaction. Cheap; the log lives in a separate
  // localStorage key, so it doesn't cycle the dashboard reducer.
  const recordOnMount = React.useCallback(
    (widgetId: string, kind: WidgetInstance["kind"]) => {
      recordInteraction({ at: new Date().toISOString(), widgetId, kind });
    },
    [recordInteraction],
  );

  // DeviceSnapshot only exposes the coarse profile; map it onto the
  // surface taxonomy the dashboard renders with.
  const surface: DeviceSurfaceProfile =
    device.profile === "mobile"
      ? "phone_large"
      : device.profile === "tablet"
        ? "tablet_portrait"
        : "desktop";

  const displayName = principal?.kind === "user" ? principal.display_name : null;

  /* ------------------------------------------------------------ */
  /* Drag orchestration — delegated to useDashboardDrag per index */
  /* ------------------------------------------------------------ */

  /* ------------------------------------------------------------ */
  /* Empty-state detection (cold-start) */
  /* ------------------------------------------------------------ */

  const allQueriesSettled =
    !tasksQuery.isLoading && !journalRecentQuery.isLoading && !booksQuery.isLoading;

  const isBrandNew =
    allQueriesSettled &&
    (tasksQuery.data?.length ?? 0) === 0 &&
    (journalRecentQuery.data?.length ?? 0) === 0 &&
    (booksQuery.data?.length ?? 0) === 0;

  const overdueTasks = (tasksQuery.data ?? []).filter((task) => {
    if (task.status === "completed" || task.status === "archived") return false;
    if (!task.deadline) return false;
    return new Date(task.deadline).getTime() < Date.now();
  }).length;
  const pendingTasks = (tasksQuery.data ?? []).filter(
    (task) => task.status === "pending" || task.status === "in_progress",
  ).length;

  if (tasksQuery.isError || journalRecentQuery.isError) {
    return (
      <WidgetError
        title="Your dashboard data is unavailable"
        message="We couldn't load your tasks and reflections. Please try again."
        onRetry={() => {
          void tasksQuery.refetch();
          void journalRecentQuery.refetch();
        }}
      />
    );
  }

  if (isBrandNew) {
    return (
      <Container>
        <Section density="comfortable">
          <EmptyDashboard displayName={displayName} />
        </Section>
      </Container>
    );
  }

  return (
    <Container>
      <Section density="comfortable">
        <Stack gap="md">
          <DashboardGreeting
            name={displayName}
            overdueCount={overdueTasks}
            pendingCount={pendingTasks}
          />

          <DashboardFrameLink state={state} />

          <WorkspaceTabs
            workspaces={state.workspaces}
            activeId={state.activeWorkspaceId}
            onSelect={helpers.setActive}
            onAdd={() => helpers.addWorkspace(makeBlankWorkspace())}
            onRename={helpers.renameWorkspace}
            {...(state.workspaces.length > 1 ? { onRemove: helpers.removeWorkspace } : {})}
          />

          {adaptationDismissed ? null : (
            <SmartAdaptationBanner
              recommendations={interactionLog.deriveAdaptations(
                activeWorkspace.widgets.filter((w) => !w.hidden),
                14,
              )}
              widgets={activeWorkspace.widgets}
              windowDays={14}
              onHide={(id) => {
                helpers.setWidgetVisibility(activeWorkspace.id, id, true);
                recordOnMount(id, "today_focus");
              }}
              onDismiss={() => setAdaptationDismissed(true)}
            />
          )}

          <WidgetToolbar
            workspace={activeWorkspace}
            editing={state.editing}
            onToggleEditing={helpers.toggleEditing}
            onAddWidget={(widget) => helpers.addWidget(activeWorkspace.id, widget)}
            onOpenAISuggest={() => {
              helpers.toggleEditing(true);
              /* SmartAddSuggestion is rendered below inside edit mode; this
                 scroll-into-view hook is wired via element id below. */
              const el = document.getElementById("smart-add-suggestion");
              if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
            }}
          />

          {state.editing ? (
            <div id="smart-add-suggestion">
              <SmartAddSuggestion
                onApply={(draft) => {
                  helpers.addWorkspace({
                    id: `ws-${Date.now()}`,
                    preset: draft.preset,
                    name: draft.name,
                    headline: draft.headline,
                    subhead: draft.subhead,
                    widgets: draft.widgets,
                    updatedAt: new Date().toISOString(),
                  });
                  helpers.toggleEditing(false);
                }}
                onDismiss={() => helpers.toggleEditing(false)}
              />
            </div>
          ) : null}

          {activeWorkspace.widgets.filter((w) => !w.hidden).length === 0 ? (
            <EmptyWorkspaceState
              workspace={activeWorkspace}
              onAddWidget={() => helpers.toggleEditing(true)}
              onAISuggest={() => helpers.toggleEditing(true)}
            />
          ) : (
            <WidgetGrid
              widgets={activeWorkspace.widgets}
              surface={surface}
              editing={state.editing}
              renderWidget={(widget, index) => (
                <DraggableWidget
                  key={widget.id}
                  workspaceId={activeWorkspace.id}
                  widget={widget}
                  index={index}
                  totalWidgets={activeWorkspace.widgets.length}
                  editing={state.editing}
                  surface={surface}
                  onMount={recordOnMount}
                  onMove={helpers.moveWidget}
                  onResize={(size) => helpers.resizeWidget(activeWorkspace.id, widget.id, size)}
                  onPriority={(priority) =>
                    helpers.setPriority(activeWorkspace.id, widget.id, priority)
                  }
                  onHide={() => helpers.setWidgetVisibility(activeWorkspace.id, widget.id, true)}
                  onRemove={() => helpers.removeWidget(activeWorkspace.id, widget.id)}
                />
              )}
            />
          )}
        </Stack>
      </Section>
    </Container>
  );
}

/* ---------------------------------------------------------------- *\
 * Drag delegate
 *
 * Hides the useDashboardDrag complexity behind a small adapter.
\* ---------------------------------------------------------------- */

function DraggableWidget(props: {
  workspaceId: string;
  widget: WidgetInstance;
  index: number;
  totalWidgets: number;
  editing: boolean;
  surface: DeviceSurfaceProfile;
  onMount: (widgetId: string, kind: WidgetInstance["kind"]) => void;
  onMove: (workspaceId: string, widgetId: string, toIndex: number) => void;
  onResize: (size: WidgetInstance["size"]) => void;
  onPriority: (priority: WidgetInstance["priority"]) => void;
  onHide: () => void;
  onRemove: () => void;
}) {
  const {
    widget,
    index,
    totalWidgets,
    editing,
    surface,
    workspaceId,
    onMount,
    onMove,
    onResize,
    onPriority,
    onHide,
    onRemove,
  } = props;

  // Record once on mount per widget id — Phase-B feeds the
  // smart-adaptation banner.
  React.useEffect(() => {
    onMount(widget.id, widget.kind);
  }, [widget.id, widget.kind, onMount]);

  const drag = useDashboardDrag({
    widget,
    surface,
    totalWidgets,
    index,
    onCommit: (toIndex) => onMove(workspaceId, widget.id, toIndex),
    disabled: !editing,
  });

  const Renderer = getWidgetRenderer(widget.kind);
  const spanForSize = columnsForSize(widget.size, surface);
  const rowsForSize = SIZE_TO_ROWS[widget.size] ?? 2;

  return (
    <div
      role="gridcell"
      aria-rowindex={Math.floor(index / Math.max(1, columnsFor(surface))) + 1}
      aria-colindex={(index % Math.max(1, columnsFor(surface))) + 1}
      data-index={String(index)}
      style={{
        gridColumn: `span ${spanForSize}`,
        gridRow: `span ${rowsForSize}`,
      }}
      className="min-w-0"
    >
      <Renderer
        widget={widget}
        editing={editing}
        onResize={onResize}
        onPriority={onPriority}
        onHide={onHide}
        onRemove={onRemove}
        dragHandleProps={{
          onPointerDown: drag.handlePointerDown,
          onKeyDown: drag.handleKeyDown,
          "aria-grabbed": drag.dragging || drag.lifted,
          tabIndex: editing ? 0 : -1,
        }}
        dragging={drag.dragging}
        lifted={drag.lifted}
        dragDeltaPx={drag.deltaPx}
        surface={surface}
        totalWidgets={totalWidgets}
      />
    </div>
  );
}

/* ---------------------------------------------------------------- *\
 * Side panel — link to the workspaces editor for full customization.
\* ---------------------------------------------------------------- */

function DashboardFrameLink({ state }: { state: ReturnType<typeof useDashboardState>["state"] }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/40 bg-card/40 px-4 py-3 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-2">
        <LayoutGrid aria-hidden="true" className="h-4 w-4 text-primary" />
        {state.workspaces.length} workspace{state.workspaces.length === 1 ? "" : "s"} ·{" "}
        {state.workspaces.reduce((sum, ws) => sum + ws.widgets.filter((w) => !w.hidden).length, 0)}{" "}
        widgets visible · Layout saved on this browser
      </span>
      <Link
        href="/dashboard/workspaces"
        className="rounded-lg border border-border/40 bg-card/70 px-3 py-1 text-xs text-foreground hover:border-primary/40"
      >
        Manage layouts
      </Link>
    </div>
  );
}

/* ---------------------------------------------------------------- *\
 * Helpers
\* ---------------------------------------------------------------- */

function makeBlankWorkspace() {
  return {
    id: `ws-${Date.now()}`,
    preset: "custom" as const,
    name: "New workspace",
    headline: "Your space — built from your prompt.",
    subhead: "Drag, resize, and tune until it fits the way you think.",
    widgets: [],
    updatedAt: new Date().toISOString(),
  };
}
