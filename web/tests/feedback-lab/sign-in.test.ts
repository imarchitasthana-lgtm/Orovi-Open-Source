import { beforeEach, expect, it, vi } from "vitest";
import { readPrincipal, readSupabaseSession, readToken, writePrincipal, writeToken } from "@/lib/auth/session";
import { signInToFeedbackLab } from "@/lib/feedback-lab/sign-in";

const passwordSignIn = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/auth", () => ({ signInWithPassword: passwordSignIn }));
beforeEach(() => { localStorage.clear(); passwordSignIn.mockReset(); });

it("stores the authenticated account without depending on the hub exchange", async () => {
  writeToken("previous-hub-token");
  writePrincipal({ kind: "user", profile_id: "previous-profile", household_id: null,
    user_id: "previous-user", email: null, role: null, display_name: null });
  passwordSignIn.mockResolvedValue({ access_token: "new-access", refresh_token: "new-refresh", expires_in: 3600,
    user: { id: "b716f4bf-ff34-4b46-8af2-d023ef71a0c1" } });
  await signInToFeedbackLab("registered@example.test", "password");
  expect(readToken()).toBeNull();
  expect(readPrincipal()).toBeNull();
  expect(readSupabaseSession()?.access_token).toBe("new-access");
  expect(passwordSignIn).toHaveBeenCalledWith("registered@example.test", "password");
});

it("does not admit an account after a failed password check", async () => {
  passwordSignIn.mockRejectedValue(new Error("Invalid credentials"));
  await expect(signInToFeedbackLab("unknown@example.test", "wrong")).rejects.toThrow("Invalid credentials");
  expect(readSupabaseSession()).toBeNull();
});
