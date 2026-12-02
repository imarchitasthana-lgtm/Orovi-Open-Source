import { signInWithPassword } from "@/lib/api/auth";
import { clearToken, writeSupabaseSession } from "@/lib/auth/session";

/** The lab needs an Orovi account, without a hub device registration. */
export async function signInToFeedbackLab(email: string, password: string): Promise<void> {
  const tokens = await signInWithPassword(email, password);
  clearToken();
  writeSupabaseSession({
    version: 1,
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
    expires_at: Math.floor(Date.now() / 1000) + tokens.expires_in,
    user: tokens.user,
  });
}
