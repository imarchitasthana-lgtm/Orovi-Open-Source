/**
 * Orovi — Trust Center security-summary deriver.
 *
 * Pure. Folds the rolling 90-day security events into a calm
 * `SecurityHomeView`. Suspicious attempts are counted from the
 * `suspicious_login_observed` event kind. The current device
 * surfaces separately from other sessions so the user sees
 * what's signed in *here* vs *elsewhere*.
 */

import { SECURITY_EVENT_WINDOW_DAYS } from "./constants";
import type { SecurityHomeView, TrustCenterInputs } from "./types";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function deriveSecurityView(
  inputs: TrustCenterInputs,
  now: Date = new Date(),
): SecurityHomeView {
  const nowMs = now.getTime();
  const windowStart = nowMs - SECURITY_EVENT_WINDOW_DAYS * MS_PER_DAY;
  const recent = inputs.security_events.filter((e) => {
    const ts = Date.parse(e.occurred_at_iso);
    return ts >= windowStart && ts <= nowMs;
  });
  const suspicious_attempts = recent.filter(
    (e) => e.kind === "suspicious_login_observed",
  ).length;
  const two_factor_enrolled = recent.some(
    (e) => e.kind === "two_factor_enrolled",
  );
  return {
    recent_events: recent,
    active_sessions: inputs.sessions,
    two_factor_enrolled,
    suspicious_attempts,
  };
}

export const __testables = {
  deriveSecurityView,
  SECURITY_EVENT_WINDOW_DAYS,
};
