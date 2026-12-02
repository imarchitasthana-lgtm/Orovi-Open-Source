import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi, beforeEach } from "vitest";
import { act, render, waitFor } from "@testing-library/react";

// ``vi.mock`` factories are hoisted to the top of the module by
// Vitest, BEFORE any module-level ``const``/``let`` declarations
// run. ``vi.hoisted`` provides a stable hook to declare spy
// references that survive that hoist and are shared between the
// factory and our inline ``expect`` blocks.
const {
  signInWithPassword,
  signUpWithPassword,
  refreshSession,
  exchangeDeviceForHubToken,
  me,
  signOutSupabase,
  signOutHub,
} = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  signUpWithPassword: vi.fn(),
  refreshSession: vi.fn(),
  exchangeDeviceForHubToken: vi.fn(),
  me: vi.fn(),
  signOutSupabase: vi.fn(),
  signOutHub: vi.fn(),
}));

vi.mock("@/lib/api/auth", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@/lib/api/auth")>();
  return {
    ...mod,
    signInWithPassword,
    signUpWithPassword,
    refreshSession,
    exchangeDeviceForHubToken,
    me,
    signOutSupabase,
    signOutHub,
  };
});

import { AuthProvider, useAuth, type AuthContextValue } from "@/components/providers/auth-provider";
import { ApiError } from "@/lib/api/errors";
import { SupabaseAuthError } from "@/lib/api/auth";
import type { Principal } from "@/lib/auth/principals";
import {
  clearToken,
  readPrincipal,
  readSupabaseSession,
  readToken,
  writePrincipal,
  writeSupabaseSession,
  writeToken,
} from "@/lib/auth/session";

interface AuthCapture {
  current: AuthContextValue | null;
}
function AuthConsumer({ onReady }: { onReady: (value: AuthContextValue) => void }) {
  const ctx = useAuth();
  onReady(ctx);
  return null;
}

function fakeUserPrincipal(profileId: string): Principal {
  return {
    kind: "user",
    profile_id: profileId,
    household_id: null,
    user_id: profileId,
    email: "test@example.test",
    role: "member",
    display_name: `Test ${profileId.slice(0, 6)}`,
  } as Principal;
}

beforeEach(() => {
  signInWithPassword.mockReset();
  signUpWithPassword.mockReset();
  refreshSession.mockReset();
  exchangeDeviceForHubToken.mockReset();
  me.mockReset();
  signOutSupabase.mockReset();
  signOutHub.mockReset();
  signOutHub.mockResolvedValue(undefined);
  clearToken();
});

afterEach(() => {
  clearToken();
});

describe("AuthProvider two-step handshake", () => {
  it("cold-start hydrates the cached principal and re-validates once via /auth/me", async () => {
    const profileId = "11111111-1111-1111-1111-111111111111";
    const nowSeconds = Math.floor(Date.now() / 1000);
    const capture: AuthCapture = { current: null };
    writeToken("hub-cached");
    writePrincipal(fakeUserPrincipal(profileId));
    writeSupabaseSession({
      version: 1,
      access_token: "sb-cached",
      refresh_token: "rb-cached",
      expires_at: nowSeconds + 3600,
      user: { id: profileId, email: "a@b.co" },
    });
    me.mockResolvedValue(fakeUserPrincipal(profileId));

    render(
      <QueryClientProvider client={new QueryClient()}>
        <AuthProvider>
          <AuthConsumer
            onReady={(v) => {
              capture.current = v;
            }}
          />
        </AuthProvider>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(capture.current?.ready).toBe(true);
    });
    expect(refreshSession).not.toHaveBeenCalled();
    expect(exchangeDeviceForHubToken).not.toHaveBeenCalled();
    expect(me).toHaveBeenCalledTimes(1);
    expect(capture.current?.principal?.profile_id).toBe(profileId);
  });

  it("expired Supabase session on mount triggers refresh; hub device preserved", async () => {
    const profileId = "22222222-2222-2222-2222-222222222222";
    const pastSeconds = Math.floor(Date.now() / 1000) - 3600;
    const capture: AuthCapture = { current: null };
    writeToken("hub-valid");
    writePrincipal(fakeUserPrincipal(profileId));
    writeSupabaseSession({
      version: 1,
      access_token: "sb-expired",
      refresh_token: "rb-rotate",
      expires_at: pastSeconds,
      user: { id: profileId, email: "a@b.co" },
    });
    refreshSession.mockResolvedValue({
      access_token: "sb-new",
      refresh_token: "rb-new",
      expires_in: 3600,
      user: { id: profileId, email: "a@b.co" },
    });
    me.mockResolvedValue(fakeUserPrincipal(profileId));

    render(
      <QueryClientProvider client={new QueryClient()}>
        <AuthProvider>
          <AuthConsumer
            onReady={(v) => {
              capture.current = v;
            }}
          />
        </AuthProvider>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(me).toHaveBeenCalled();
    });
    // Supabase refresh runs once; the existing hub device is
    // preserved because /auth/me succeeded with the existing
    // hub_token (mock). device-register is reserved for the 401
    // retry path which is covered by the next test.
    expect(refreshSession).toHaveBeenCalledTimes(1);
    expect(refreshSession).toHaveBeenCalledWith("rb-rotate", expect.any(Object));
    expect(exchangeDeviceForHubToken).not.toHaveBeenCalled();
    expect(readToken()).toBe("hub-valid");
    expect(readSupabaseSession()?.access_token).toBe("sb-new");
  });

  it("/auth/me 401 refreshes Supabase, re-registers device, and retries /auth/me", async () => {
    const profileId = "33333333-3333-3333-3333-333333333333";
    const nowSeconds = Math.floor(Date.now() / 1000);
    const capture: AuthCapture = { current: null };
    writeToken("hub-rejected");
    writePrincipal(fakeUserPrincipal(profileId));
    writeSupabaseSession({
      version: 1,
      access_token: "sb-1",
      refresh_token: "rb-rotate-me",
      expires_at: nowSeconds + 3600,
      user: { id: profileId, email: "a@b.co" },
    });
    me.mockRejectedValueOnce(
      new ApiError({
        code: "invalid_token",
        category: "AUTH",
        message: "unauthorized",
        status: 401,
      }),
    );
    refreshSession.mockResolvedValueOnce({
      access_token: "sb-2",
      refresh_token: "rb-rotate-me2",
      expires_in: 3600,
      user: { id: profileId, email: "a@b.co" },
    });
    exchangeDeviceForHubToken.mockResolvedValueOnce({
      device_id: "device-2",
      hub_token: "hub-2",
    });
    me.mockResolvedValueOnce(fakeUserPrincipal(profileId));

    render(
      <QueryClientProvider client={new QueryClient()}>
        <AuthProvider>
          <AuthConsumer
            onReady={(v) => {
              capture.current = v;
            }}
          />
        </AuthProvider>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(me).toHaveBeenCalledTimes(2);
    });
    expect(refreshSession).toHaveBeenCalledTimes(1);
    expect(exchangeDeviceForHubToken).toHaveBeenCalledTimes(1);
    expect(exchangeDeviceForHubToken).toHaveBeenCalledWith(
      "sb-2",
      expect.any(Object),
      expect.any(AbortSignal),
    );
    expect(readToken()).toBe("hub-2");
    expect(capture.current?.principal?.profile_id).toBe(profileId);
  });

  it("signOut calls Supabase logout and wipes all three localStorage keys", async () => {
    const profileId = "44444444-4444-4444-4444-444444444444";
    const nowSeconds = Math.floor(Date.now() / 1000);
    const capture: AuthCapture = { current: null };
    writeToken("hub-to-clear");
    writePrincipal(fakeUserPrincipal(profileId));
    writeSupabaseSession({
      version: 1,
      access_token: "sb-to-clear",
      refresh_token: "rb-to-clear",
      expires_at: nowSeconds + 3600,
      user: { id: profileId, email: "a@b.co" },
    });
    me.mockResolvedValue(fakeUserPrincipal(profileId));
    signOutSupabase.mockResolvedValueOnce(undefined);

    render(
      <QueryClientProvider client={new QueryClient()}>
        <AuthProvider>
          <AuthConsumer
            onReady={(v) => {
              capture.current = v;
            }}
          />
        </AuthProvider>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(capture.current?.ready).toBe(true);
    });
    await act(async () => {
      await capture.current?.signOut();
    });

    expect(signOutSupabase).toHaveBeenCalledWith("sb-to-clear");
    expect(signOutHub).toHaveBeenCalledWith("hub-to-clear");
    expect(readToken()).toBeNull();
    expect(readPrincipal()).toBeNull();
    expect(readSupabaseSession()).toBeNull();
    expect(capture.current?.principal).toBeNull();
  });
});

describe("signup handshake", () => {
  const user = { id: "55555555-5555-4555-8555-555555555555", email: "signup@example.test" };
  const session = {
    access_token: "signup-access",
    refresh_token: "signup-refresh",
    expires_in: 3600,
    user,
  };
  async function mount() {
    const capture: AuthCapture = { current: null };
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AuthProvider>
          <AuthConsumer
            onReady={(value) => {
              capture.current = value;
            }}
          />
        </AuthProvider>
      </QueryClientProvider>,
    );
    await waitFor(() => expect(capture.current?.ready).toBe(true));
    return capture;
  }
  it("does not create a device before email confirmation", async () => {
    signUpWithPassword.mockResolvedValue({ user, session: null });
    const capture = await mount();
    await act(async () => {
      expect(await capture.current!.signUp(user.email, "strong-password")).toEqual({
        awaitingEmailConfirmation: true,
      });
    });
    expect(exchangeDeviceForHubToken).not.toHaveBeenCalled();
    expect(readSupabaseSession()).toBeNull();
    expect(capture.current!.principal).toBeNull();
  });
  it("finishes registration before opening the workspace", async () => {
    signUpWithPassword.mockResolvedValue({ user, session });
    exchangeDeviceForHubToken.mockResolvedValue({ hub_token: "signup-hub", device_id: "device" });
    me.mockResolvedValue(fakeUserPrincipal(user.id));
    const capture = await mount();
    await act(async () => {
      await capture.current!.signUp(user.email, "strong-password");
    });
    expect(exchangeDeviceForHubToken).toHaveBeenCalledWith(
      session.access_token,
      expect.any(Object),
    );
    expect(readToken()).toBe("signup-hub");
    expect(capture.current!.principal?.profile_id).toBe(user.id);
  });
  it("explains account creation success when the workspace is unavailable", async () => {
    signUpWithPassword.mockResolvedValue({ user, session });
    exchangeDeviceForHubToken.mockRejectedValue(new Error("backend unavailable"));
    const capture = await mount();
    await act(async () => {
      await expect(capture.current!.signUp(user.email, "strong-password")).rejects.toThrow(
        "Your account was created",
      );
    });
    expect(capture.current!.principal).toBeNull();
    expect(readToken()).toBeNull();
  });
});

describe("account isolation", () => {
  const profileId = "66666666-6666-4666-8666-666666666666";
  function seedSession(expiresAt = Math.floor(Date.now() / 1000) + 3600) {
    writeToken("hub-private");
    writePrincipal(fakeUserPrincipal(profileId));
    writeSupabaseSession({
      version: 1,
      access_token: "access-private",
      refresh_token: "refresh-private",
      expires_at: expiresAt,
      user: { id: profileId },
    });
  }
  async function mount() {
    const capture: AuthCapture = { current: null };
    const client = new QueryClient();
    render(
      <QueryClientProvider client={client}>
        <AuthProvider>
          <AuthConsumer
            onReady={(value) => {
              capture.current = value;
            }}
          />
        </AuthProvider>
      </QueryClientProvider>,
    );
    await waitFor(() => expect(capture.current?.ready).toBe(true));
    return { capture, client };
  }
  it("clears private records before a slow remote logout finishes", async () => {
    seedSession();
    me.mockResolvedValue(fakeUserPrincipal(profileId));
    let finishLogout!: () => void;
    signOutSupabase.mockReturnValue(
      new Promise<void>((resolve) => {
        finishLogout = resolve;
      }),
    );
    const { capture, client } = await mount();
    client.setQueryData(["tasks"], [{ title: "First account private task" }]);
    let pending!: Promise<void>;
    act(() => {
      pending = capture.current!.signOut();
    });
    expect(readToken()).toBeNull();
    expect(capture.current!.principal).toBeNull();
    expect(client.getQueryData(["tasks"])).toBeUndefined();
    await act(async () => {
      finishLogout();
      await pending;
    });
  });
  it("does not restore a principal when an old auth read finishes after sign-out", async () => {
    seedSession();
    let finishRead!: (value: Principal) => void;
    me.mockReturnValue(
      new Promise<Principal>((resolve) => {
        finishRead = resolve;
      }),
    );
    const { capture } = await mount();
    await act(async () => {
      await capture.current!.signOut();
    });
    await act(async () => {
      finishRead(fakeUserPrincipal(profileId));
    });
    expect(capture.current!.principal).toBeNull();
    expect(readPrincipal()).toBeNull();
    expect(readToken()).toBeNull();
  });
  it.each(["password", "device", "principal"])(
    "ignores a delayed %s response after sign-out",
    async (stage) => {
      const tokens = { access_token: "late-access", refresh_token: "late-refresh",
        expires_in: 3600, user: { id: profileId } };
      let release!: (value: any) => void;
      const delayed = new Promise<any>((resolve) => { release = resolve; });
      signInWithPassword.mockReturnValue(stage === "password" ? delayed : Promise.resolve(tokens));
      exchangeDeviceForHubToken.mockReturnValue(stage === "device" ? delayed :
        Promise.resolve({ hub_token: "late-hub", device_id: "late-device" }));
      me.mockReturnValue(stage === "principal" ? delayed : Promise.resolve(fakeUserPrincipal(profileId)));
      const { capture } = await mount();
      let signingIn!: Promise<void>;
      act(() => { signingIn = capture.current!.signIn("a@example.test", "password"); });
      const outcome = signingIn.catch((error: Error) => error);
      if (stage !== "password") await waitFor(() => expect(exchangeDeviceForHubToken).toHaveBeenCalled());
      if (stage === "principal") await waitFor(() => expect(me).toHaveBeenCalled());
      await act(async () => { await capture.current!.signOut(); });
      await act(async () => {
        release(stage === "password" ? tokens : stage === "device" ?
          { hub_token: "late-hub", device_id: "late-device" } : fakeUserPrincipal(profileId));
        await outcome;
      });
      expect(readToken()).toBeNull();
      expect(readSupabaseSession()).toBeNull();
      expect(readPrincipal()).toBeNull();
      expect(capture.current!.principal).toBeNull();
    },
  );

  it("does not overwrite a newer account with an earlier delayed sign-in", async () => {
    const newerId = "77777777-7777-4777-8777-777777777777";
    let release!: (value: any) => void;
    signInWithPassword.mockReturnValueOnce(new Promise((resolve) => { release = resolve; }));
    signInWithPassword.mockResolvedValueOnce({ access_token: "new-access", refresh_token: "new-refresh",
      expires_in: 3600, user: { id: newerId } });
    exchangeDeviceForHubToken.mockResolvedValue({ hub_token: "new-hub", device_id: "new-device" });
    me.mockResolvedValue(fakeUserPrincipal(newerId));
    const { capture } = await mount();
    let earlier!: Promise<void>;
    act(() => { earlier = capture.current!.signIn("earlier@example.test", "password"); });
    const outcome = earlier.catch((error: Error) => error);
    await act(async () => { await capture.current!.signIn("newer@example.test", "password"); });
    await act(async () => {
      release({ access_token: "old-access", refresh_token: "old-refresh", expires_in: 3600,
        user: { id: profileId } });
      await outcome;
    });
    expect(readToken()).toBe("new-hub");
    expect(readSupabaseSession()?.user.id).toBe(newerId);
    expect(readPrincipal()?.profile_id).toBe(newerId);
    expect(capture.current!.principal?.profile_id).toBe(newerId);
  });

  it("removes a cached login when its expired refresh token is rejected", async () => {
    seedSession(Math.floor(Date.now() / 1000) - 60);
    refreshSession.mockRejectedValue(
      new SupabaseAuthError({
        status: 400,
        code: "invalid_grant",
        message: "Refresh token expired",
      }),
    );
    const { capture } = await mount();
    await waitFor(() => expect(capture.current!.principal).toBeNull());
    expect(readSupabaseSession()).toBeNull();
    expect(readToken()).toBeNull();
    expect(me).not.toHaveBeenCalled();
  });
  it("clears partial session when hub token is missing but principal exists", async () => {
    // Simulate a partial session: hub_token was cleared but principal remains
    const profileId = "88888888-8888-4888-8888-888888888888";
    const nowSeconds = Math.floor(Date.now() / 1000);
    const capture: AuthCapture = { current: null };
    // Only write principal and supabase session - no hub token
    writePrincipal(fakeUserPrincipal(profileId));
    writeSupabaseSession({
      version: 1,
      access_token: "sb-partial",
      refresh_token: "rb-partial",
      expires_at: nowSeconds + 3600,
      user: { id: profileId, email: "partial@example.test" },
    });
    // No hub token written

    render(
      <QueryClientProvider client={new QueryClient()}>
        <AuthProvider>
          <AuthConsumer
            onReady={(v) => {
              capture.current = v;
            }}
          />
        </AuthProvider>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(capture.current?.ready).toBe(true);
    });
    // Partial session should be cleared - no authenticated state
    expect(capture.current?.principal).toBeNull();
    expect(readToken()).toBeNull();
    expect(readSupabaseSession()).toBeNull();
    expect(readPrincipal()).toBeNull();
  });
  it("clears partial session when supabase session is missing but principal exists", async () => {
    // Simulate a partial session: supabase session was cleared but hub_token and principal remain
    const profileId = "99999999-9999-4999-9999-999999999999";
    const nowSeconds = Math.floor(Date.now() / 1000);
    const capture: AuthCapture = { current: null };
    // Only write hub token and principal - no supabase session
    writeToken("hub-partial");
    writePrincipal(fakeUserPrincipal(profileId));
    // No supabase session written

    render(
      <QueryClientProvider client={new QueryClient()}>
        <AuthProvider>
          <AuthConsumer
            onReady={(v) => {
              capture.current = v;
            }}
          />
        </AuthProvider>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(capture.current?.ready).toBe(true);
    });
    // Partial session should be cleared - no authenticated state
    expect(capture.current?.principal).toBeNull();
    expect(readToken()).toBeNull();
    expect(readSupabaseSession()).toBeNull();
    expect(readPrincipal()).toBeNull();
  });
  it("starts the next account with an empty record cache", async () => {
    const { capture, client } = await mount();
    client.setQueryData(["tasks"], [{ title: "Old account task" }]);
    const user = { id: profileId, email: "next@example.test" };
    signInWithPassword.mockResolvedValue({
      access_token: "next-access",
      refresh_token: "next-refresh",
      expires_in: 3600,
      user,
    });
    exchangeDeviceForHubToken.mockResolvedValue({
      hub_token: "next-hub",
      device_id: "next-device",
    });
    me.mockResolvedValue(fakeUserPrincipal(profileId));
    await act(async () => {
      await capture.current!.signIn(user.email, "password");
    });
    expect(client.getQueryData(["tasks"])).toBeUndefined();
    expect(capture.current!.principal?.profile_id).toBe(profileId);
  });
  it("preserves the login during a temporary auth-server outage", async () => {
    seedSession(Math.floor(Date.now() / 1000) - 60);
    refreshSession.mockRejectedValue(
      new SupabaseAuthError({
        status: 503,
        code: "unavailable",
        message: "Temporary outage",
      }),
    );
    const { capture } = await mount();
    await waitFor(() => expect(capture.current!.validating).toBe(false));
    expect(capture.current!.principal?.profile_id).toBe(profileId);
    expect(readToken()).toBe("hub-private");
  });
  it("recovers valid token and supabase session when cached principal is absent", async () => {
    // Simulate a scenario where sign-in partially failed and only token+supabase were written
    // (e.g., hub_token and access_token were stored, but principal write failed or was skipped)
    const profileId = "aaaaaaaaaaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
    const nowSeconds = Math.floor(Date.now() / 1000);
    const capture: AuthCapture = { current: null };
    // Write valid hub token and supabase session, but NO principal
    writeToken("hub-for-recovery");
    writeSupabaseSession({
      version: 1,
      access_token: "sb-recovery",
      refresh_token: "rb-recovery",
      expires_at: nowSeconds + 3600,
      user: { id: profileId, email: "recover@example.test" },
    });
    // No principal written

    me.mockResolvedValue(fakeUserPrincipal(profileId));

    render(
      <QueryClientProvider client={new QueryClient()}>
        <AuthProvider>
          <AuthConsumer
            onReady={(v) => {
              capture.current = v;
            }}
          />
        </AuthProvider>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(capture.current?.ready).toBe(true);
    });
    // Should recover by calling /auth/me and setting the principal
    expect(me).toHaveBeenCalledTimes(1);
    expect(readToken()).toBe("hub-for-recovery");
    expect(readSupabaseSession()?.access_token).toBe("sb-recovery");
    expect(capture.current?.principal?.profile_id).toBe(profileId);
    expect(readPrincipal()?.profile_id).toBe(profileId);
  });
});
