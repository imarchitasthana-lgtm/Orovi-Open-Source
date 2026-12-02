/**
 * Orovi — Principal types.
 *
 * Mirrors `hub/src/orovi/application/security/principal.py` (ADR-006).
 * A Principal is the *authenticated caller* of a Orovi endpoint;
 * there are exactly two kinds today, and the public dict the backend
 * returns from `/api/v1/auth/me` is shaped accordingly.
 */

export type PrincipalKind = "user" | "device";

interface BasePrincipal {
  kind: PrincipalKind;
  profile_id: string;
  household_id: string | null;
}

export interface UserPrincipal extends BasePrincipal {
  kind: "user";
  user_id: string;
  email: string | null;
  role: string | null;
  display_name: string | null;
}

export interface DevicePrincipal extends BasePrincipal {
  kind: "device";
  device_id: string;
  device_name: string | null;
  device_platform: string | null;
}

export type Principal = UserPrincipal | DevicePrincipal;

/**
 * Narrowing helpers — call sites can rely on `isUserPrincipal(p)` to
 * prove the variant and access user-only fields without casts.
 */
export function isUserPrincipal(p: Principal | null): p is UserPrincipal {
  return p?.kind === "user";
}
export function isDevicePrincipal(p: Principal | null): p is DevicePrincipal {
  return p?.kind === "device";
}
