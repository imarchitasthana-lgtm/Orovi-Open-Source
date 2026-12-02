import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("@/config/env", () => ({
  supabaseAnonKey: "public-test-key",
  supabaseUrl: "https://auth.example.test",
  resolveBrowserBaseUrl: (url: string) => url,
}));
import { confirmationSession, signUpWithPassword } from "@/lib/api/auth";
const user = { id: "11111111-1111-4111-8111-111111111111", email: "test@example.test" };
const tokens = {
  user,
  access_token: "access",
  refresh_token: "refresh",
  token_type: "bearer",
  expires_in: 3600,
};
const fetchMock = vi.fn();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());
function respond(body: unknown) {
  fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status: 200 }));
}
describe("signup REST responses", () => {
  it("includes legal acknowledgement only when supplied by the signup form", async () => {
    respond(user);
    const acknowledgement = {
      terms_version: "2026-09-30-draft",
      privacy_version: "2026-09-30-draft",
      acknowledged_at: "2026-09-30T12:00:00Z",
      adult_confirmed: true,
    };
    await signUpWithPassword(user.email, "strong-password", {
      legalAcknowledgement: acknowledgement,
    });
    expect(JSON.parse(fetchMock.mock.calls[0]![1].body)).toEqual({
      email: user.email,
      password: "strong-password",
      data: { legal_acknowledgement: acknowledgement },
    });
  });
  it("accepts the bare user returned when email confirmation is required", async () => {
    respond(user);
    expect(await signUpWithPassword(user.email, "strong-password")).toEqual({
      user,
      session: null,
    });
    expect(String(fetchMock.mock.calls[0]![0])).toContain("redirect_to=");
    expect(decodeURIComponent(String(fetchMock.mock.calls[0]![0]))).toContain("/auth/callback");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it("accepts auto-confirmed top-level tokens", async () => {
    respond(tokens);
    expect(await signUpWithPassword(user.email, "strong-password")).toEqual({
      user,
      session: tokens,
    });
  });
  it("accepts explicit null-session envelopes", async () => {
    respond({ user, session: null });
    expect((await signUpWithPassword(user.email, "strong-password")).session).toBeNull();
  });
  it("rejects incomplete token responses instead of announcing confirmation", async () => {
    respond({ user, access_token: "access" });
    await expect(signUpWithPassword(user.email, "strong-password")).rejects.toMatchObject({
      code: "supabase_envelope_mismatch",
    });
  });
});
describe("email confirmation", () => {
  it("validates identity using the access token before returning a session", async () => {
    respond(user);
    const session = await confirmationSession(
      "#access_token=access&refresh_token=refresh&expires_in=3600&type=signup",
    );
    expect(session.user).toEqual(user);
    expect(fetchMock.mock.calls[0]![1].headers.Authorization).toBe("Bearer access");
  });
  it.each([
    "#error_code=otp_expired",
    "#access_token=access",
    "#access_token=access&refresh_token=refresh&expires_in=3600&type=recovery",
  ])("rejects unusable links: %s", async (fragment) => {
    await expect(confirmationSession(fragment)).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("does not accept a token rejected by Auth", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ error_code: "bad_jwt", msg: "Invalid" }), { status: 401 }),
    );
    await expect(
      confirmationSession("#access_token=access&refresh_token=refresh&expires_in=3600"),
    ).rejects.toMatchObject({ status: 401 });
  });
});

import { webcrypto } from "node:crypto";
import { exchangeSocialCode, getSocialProviders, startSocialSignIn } from "@/lib/api/auth";
describe("social auth", () => {
  it("reads enabled providers from the auth service", async () => {
    respond({ external: { google: true, apple: false } });
    expect(await getSocialProviders()).toEqual({ google: true, apple: false });
  });
  it("uses PKCE without putting the verifier into the authorization URL", async () => {
    vi.stubGlobal("crypto", webcrypto);
    const url = new URL(await startSocialSignIn("google"));
    expect(url.searchParams.get("provider")).toBe("google");
    expect(url.searchParams.get("code_challenge")).toHaveLength(43);
    expect(url.searchParams.get("code_challenge_method")).toBe("s256");
    const stored = JSON.parse(sessionStorage.getItem("orovi.oauth.pkce.v1")!);
    expect(url.toString()).not.toContain(stored.verifier);
    respond(tokens);
    await exchangeSocialCode("single-use-code");
    expect(JSON.parse(fetchMock.mock.calls[0]![1].body)).toEqual({
      auth_code: "single-use-code",
      code_verifier: stored.verifier,
    });
    expect(sessionStorage.getItem("orovi.oauth.pkce.v1")).toBeNull();
  });
  it("rejects an expired OAuth callback before a token request", async () => {
    sessionStorage.setItem(
      "orovi.oauth.pkce.v1",
      JSON.stringify({ verifier: "x".repeat(64), createdAt: Date.now() - 660000 }),
    );
    await expect(exchangeSocialCode("expired")).rejects.toThrow(/expired/);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
