/** Dashboard layouts are saved locally. Cloud sync is not implemented. */

import type { DashboardState } from "@/lib/widgets/types";

/**
 * Server response envelope.
 *   - state: the canonical server state (may differ from caller).
 *   - conflict: true iff the server's updatedAt was newer than the
 *     caller's, meaning the caller wrote on top of a fresher state.
 */
export interface WorkspacesPutResponse {
  state: DashboardState;
  conflict: boolean;
}

export function workspacesPath(): string {
  return "/api/workspaces";
}

/**
 * Server-shaped GET. Returns the user's last-known dashboard
 * state. Unavailable until a live authenticated endpoint is implemented.
 */
export async function getWorkspaces(signal?: AbortSignal): Promise<DashboardState> {
  void signal;
  throw new Error("Dashboard cloud sync is not available yet.");
}

/**
 * Server-shaped PUT. Last-writer-wins is enforced by the server
 * here; if the supplied `updatedAt` (workspace as a whole) doesn't
 * match the server's last-known version, the response carries
 * `conflict: true` and the server's own state, so the caller can
 * reconcile.
 */
export async function putWorkspaces(
  _state: DashboardState,
  signal?: AbortSignal,
): Promise<WorkspacesPutResponse> {
  void signal;
  throw new Error("Dashboard cloud sync is not available yet. Layouts are saved on this browser.");
}

/**
 * Pure helper for conflict reconciliation — given a local state and
 * a server state, return the state with the newer `updatedAt`
 * (the most-recent write wins). Per the architecture call, last-
 * writer-wins; no user-blocking.
 */
export function reconcileDashboardStates(
  local: DashboardState,
  server: DashboardState,
): DashboardState {
  const localStamp = latestWorkspaceUpdatedAt(local);
  const serverStamp = latestWorkspaceUpdatedAt(server);
  if (serverStamp > localStamp) return server;
  return local;
}

function latestWorkspaceUpdatedAt(state: DashboardState): string {
  let latest = state.workspaces[0]?.updatedAt ?? "1970-01-01T00:00:00.000Z";
  for (const ws of state.workspaces) {
    if (ws.updatedAt > latest) latest = ws.updatedAt;
  }
  return latest;
}
