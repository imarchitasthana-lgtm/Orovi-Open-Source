"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef } from "react";

import {
  createDefaultWorkspace,
  createInitialDashboardState,
  reduceDashboard,
} from "@/lib/widgets/reducer";
import {
  clearDashboardState,
  loadDashboardStateBrowser,
  saveDashboardState,
} from "@/lib/widgets/persistence";
import type {
  DashboardEvent,
  DashboardState,
  WidgetInstance,
} from "@/lib/widgets/types";

/**
 * Orovi — Dashboard state orchestrator hook.
 *
 * Wires the pure reducer to React + localStorage with hydration
 * safety. The first render returns the default state (no flash);
 * `useEffect` hydrates from `localStorage` on the next tick. State
 * is persisted on every revision bump.
 *
 * `dispatch` accepts `DashboardEvent` directly — the reducer is
 * the contract surface, and the helper methods below are sugar
 * over the dispatch layer.
 */
export function useDashboardState(): UseDashboardState {
  const [state, baseDispatch] = useReducer(
    reduceDashboard,
    undefined,
    createInitialDashboardState,
  );

  // Avoid double init from React strict-mode dev double-invocations.
  const hydratedRef = useRef(false);

  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    const loaded = loadDashboardStateBrowser();
    if (loaded) {
      baseDispatch({ type: "INIT", state: loaded });
    }
  }, []);

  // Persist on revision change. Hydration safety: read state on the
  // tick it changed and write to storage. Effect deps are revision
  // + workspaces + active id so all four surfaces can re-persist.
  useEffect(() => {
    if (!hydratedRef.current) return;
    saveDashboardState(state);
  }, [state]);

  const dispatch = useCallback(
    (event: DashboardEvent) => {
      baseDispatch(event);
    },
    [],
  );

  /* ---------------------------------------------------------------- *\
   * Sugar over dispatch
  \* ---------------------------------------------------------------- */

  const setActive = useCallback(
    (workspaceId: string) => dispatch({ type: "SET_ACTIVE", workspaceId }),
    [dispatch],
  );

  const addWorkspace = useCallback(
    (workspace: DashboardState["workspaces"][number]) =>
      dispatch({ type: "ADD_WORKSPACE", workspace }),
    [dispatch],
  );

  const renameWorkspace = useCallback(
    (workspaceId: string, name: string) =>
      dispatch({ type: "RENAME_WORKSPACE", workspaceId, name }),
    [dispatch],
  );

  const removeWorkspace = useCallback(
    (workspaceId: string, fallbackId?: string) =>
      dispatch({
        type: "REMOVE_WORKSPACE",
        workspaceId,
        fallbackId,
      }),
    [dispatch],
  );

  const addWidget = useCallback(
    (workspaceId: string, widget: WidgetInstance) =>
      dispatch({ type: "ADD_WIDGET", workspaceId, widget }),
    [dispatch],
  );

  const insertWidgetAt = useCallback(
    (workspaceId: string, widget: WidgetInstance, index: number) =>
      dispatch({
        type: "INSERT_WIDGET_AT",
        workspaceId,
        widget,
        index,
      }),
    [dispatch],
  );

  const removeWidget = useCallback(
    (workspaceId: string, widgetId: string) =>
      dispatch({ type: "REMOVE_WIDGET", workspaceId, widgetId }),
    [dispatch],
  );

  const moveWidget = useCallback(
    (workspaceId: string, widgetId: string, toIndex: number) =>
      dispatch({ type: "MOVE_WIDGET", workspaceId, widgetId, toIndex }),
    [dispatch],
  );

  const resizeWidget = useCallback(
    (workspaceId: string, widgetId: string, size: WidgetInstance["size"]) =>
      dispatch({ type: "RESIZE_WIDGET", workspaceId, widgetId, size }),
    [dispatch],
  );

  const setPriority = useCallback(
    (
      workspaceId: string,
      widgetId: string,
      priority: WidgetInstance["priority"],
    ) =>
      dispatch({ type: "SET_PRIORITY", workspaceId, widgetId, priority }),
    [dispatch],
  );

  const setWidgetVisibility = useCallback(
    (workspaceId: string, widgetId: string, hidden: boolean) =>
      dispatch({
        type: "SET_WIDGET_VISIBILITY",
        workspaceId,
        widgetId,
        hidden,
      }),
    [dispatch],
  );

  const toggleEditing = useCallback(
    (editing: boolean) => dispatch({ type: "TOGGLE_EDITING", editing }),
    [dispatch],
  );

  const resetWorkspace = useCallback(
    (workspace: DashboardState["workspaces"][number]) =>
      dispatch({ type: "RESET_WORKSPACE", workspace }),
    [dispatch],
  );

  const importLayout = useCallback(
    (next: DashboardState) => dispatch({ type: "IMPORT_LAYOUT", state: next }),
    [dispatch],
  );

  const clearPersisted = useCallback(() => {
    clearDashboardState();
    baseDispatch({
      type: "INIT",
      state: createInitialDashboardState(),
    });
  }, []);

  /* ---------------------------------------------------------------- *\
   * Derived selectors
  \* ---------------------------------------------------------------- */

  const activeWorkspace = useMemo<DashboardState["workspaces"][number]>(
    () =>
      state.workspaces.find((w) => w.id === state.activeWorkspaceId) ??
      state.workspaces[0] ??
      createDefaultWorkspace(),
    [state.workspaces, state.activeWorkspaceId],
  );

  return {
    state,
    dispatch,
    activeWorkspace,
    hydrated: hydratedRef.current,
    helpers: {
      setActive,
      addWorkspace,
      renameWorkspace,
      removeWorkspace,
      addWidget,
      insertWidgetAt,
      removeWidget,
      moveWidget,
      resizeWidget,
      setPriority,
      setWidgetVisibility,
      toggleEditing,
      resetWorkspace,
      importLayout,
      clearPersisted,
    },
  };
}

export interface UseDashboardState {
  state: DashboardState;
  dispatch: (event: DashboardEvent) => void;
  activeWorkspace: DashboardState["workspaces"][number];
  hydrated: boolean;
  helpers: {
    setActive: (workspaceId: string) => void;
    addWorkspace: (
      workspace: DashboardState["workspaces"][number],
    ) => void;
    renameWorkspace: (workspaceId: string, name: string) => void;
    removeWorkspace: (workspaceId: string, fallbackId?: string) => void;
    addWidget: (workspaceId: string, widget: WidgetInstance) => void;
    insertWidgetAt: (
      workspaceId: string,
      widget: WidgetInstance,
      index: number,
    ) => void;
    removeWidget: (workspaceId: string, widgetId: string) => void;
    moveWidget: (
      workspaceId: string,
      widgetId: string,
      toIndex: number,
    ) => void;
    resizeWidget: (
      workspaceId: string,
      widgetId: string,
      size: WidgetInstance["size"],
    ) => void;
    setPriority: (
      workspaceId: string,
      widgetId: string,
      priority: WidgetInstance["priority"],
    ) => void;
    setWidgetVisibility: (
      workspaceId: string,
      widgetId: string,
      hidden: boolean,
    ) => void;
    toggleEditing: (editing: boolean) => void;
    resetWorkspace: (
      workspace: DashboardState["workspaces"][number],
    ) => void;
    importLayout: (state: DashboardState) => void;
    clearPersisted: () => void;
  };
}
