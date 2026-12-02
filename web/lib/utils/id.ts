/**
 * Orovi — request id generator.
 *
 * The backend's `CorrelationIdMiddleware` accepts inbound `X-Request-ID`
 * headers of 8-64 hex characters (see `hub/src/orovi/presentation/
 * api/middleware.py`). The frontend sends one of these on every
 * outbound request so server and client logs trace the same breadcrumb.
 *
 * We use `crypto.randomUUID()` because it is universally available in
 * modern browsers and Node 19+; the output is a 32-char hex with no
 * hyphens, exactly fitting the bounding validator.
 */
export function requestId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID().replace(/-/g, "");
  }
  // Fallback for environments without crypto.randomUUID. 32 hex chars.
  let out = "";
  for (let i = 0; i < 32; i += 1) {
    out += Math.floor(Math.random() * 16).toString(16);
  }
  return out;
}

/** Validate that a string is a canonical UUID (with hyphens). */
export function isValidUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
