import { z } from "zod";

export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "private, no-store", Vary: "Authorization" };
const userSchema = z.object({
  id: z.string().uuid(),
  role: z.literal("authenticated"),
  is_anonymous: z.boolean().optional(),
});
const feedbackSchema = z.object({
  id: z.string().uuid(),
  message: z.string().trim().min(1).max(4000),
  suggestion: z.string().trim().max(2000).optional().default(""),
}).strict();
const reply = (error: string, status: number) => Response.json({ error }, { status, headers });

async function verifyAccount(request: Request) {
  const authorization = request.headers.get("authorization");
  if (!authorization || !/^Bearer \S+$/i.test(authorization) || authorization.length > 8192) {
    return { error: reply("Sign in to send feedback.", 401) } as const;
  }
  const url = process.env.SUPABASE_INTERNAL_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return { error: reply("Account verification is temporarily unavailable.", 503) } as const;
  }
  const baseUrl = url.replace(/\/$/, "");
  try {
    const result = await fetch(baseUrl + "/auth/v1/user", {
      headers: { apikey: key, Authorization: authorization },
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10_000),
    });
    if (result.status === 401 || result.status === 403) {
      return { error: reply("Your session has expired. Sign in again.", 401) } as const;
    }
    if (!result.ok) throw new Error("Account verification failed");
    const user = userSchema.safeParse(await result.json());
    if (!user.success) throw new Error("Invalid verified user response");
    if (user.data.is_anonymous) {
      return { error: reply("An Orovi account is required.", 403) } as const;
    }
    return { userId: user.data.id, baseUrl, key, authorization } as const;
  } catch {
    return { error: reply("Account verification is temporarily unavailable. Please retry.", 503) } as const;
  }
}

/** Verify sign-in before showing the form; never expose other users' reports. */
export async function GET(request: Request): Promise<Response> {
  const account = await verifyAccount(request);
  if (account.error) return account.error;
  return Response.json({ accountId: account.userId }, { headers });
}

/** The user's token lets database RLS enforce ownership independently. */
export async function POST(request: Request): Promise<Response> {
  const account = await verifyAccount(request);
  if (account.error) return account.error;
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return reply("Please send valid feedback.", 400);
  }
  if (Number(request.headers.get("content-length")) > 32_768) {
    return reply("Your feedback is too long.", 413);
  }
  let input: z.infer<typeof feedbackSchema>;
  try {
    const body = await request.text();
    if (body.length > 32_768) return reply("Your feedback is too long.", 413);
    const parsed = feedbackSchema.safeParse(JSON.parse(body));
    if (!parsed.success) return reply("Describe what happened (up to 4,000 characters). Your suggestion can be up to 2,000 characters.", 400);
    input = parsed.data;
  } catch {
    return reply("Please send valid feedback.", 400);
  }
  try {
    const authHeaders = { apikey: account.key, Authorization: account.authorization };
    const result = await fetch(account.baseUrl + "/rest/v1/feedback_reports", {
      method: "POST",
      headers: { ...authHeaders, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({
        id: input.id, user_id: account.userId,
        message: input.message, suggestion: input.suggestion || null,
      }),
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10_000),
    });
    if (result.status === 401 || result.status === 403) {
      return reply("Your session has expired. Sign in again.", 401);
    }
    if (result.status === 409) {
      // Confirm a retry after a lost response without creating a duplicate.
      // RLS hides conflicting IDs belonging to other users.
      const existing = await fetch(account.baseUrl + "/rest/v1/feedback_reports?select=id&id=eq." + input.id, {
        headers: authHeaders, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10_000),
      });
      if (!existing.ok) throw new Error("Could not confirm previous report");
      const rows = z.array(z.object({ id: z.string().uuid() })).parse(await existing.json());
      if (!rows.some(row => row.id === input.id)) return reply("Could not send feedback. Please retry.", 409);
    } else if (!result.ok) {
      throw new Error("Feedback storage failed");
    }
    return Response.json({ sent: true, id: input.id }, { status: 201, headers });
  } catch {
    return reply("Your feedback could not be sent. Please retry.", 503);
  }
}
