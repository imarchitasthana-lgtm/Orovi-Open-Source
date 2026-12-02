import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { z } from "zod";

import { hubUrl } from "@/config/env";

const MAX_SUBMISSIONS_PER_IP = 5;
const RATE_LIMIT_WINDOW_SECONDS = 3600;

const signupSchema = z
  .object({
    email: z.string().trim().email("Enter a valid email address.").max(254),
    name: z.string().trim().min(1).max(80).optional(),
    preferred_theme: z.enum(["charcoal_sage", "ivory_forest", "midnight_lavender"]).optional(),
    ref: z.string().trim().toLowerCase().max(16).optional().catch(undefined),
    referral_code: z.string().trim().toLowerCase().max(16).optional().catch(undefined),
    website: z.string().max(0).optional(),
  })
  .refine((value) => Boolean(value.name) === Boolean(value.preferred_theme), {
    message: "Provide your name and a colour choice.",
  });

const hubResponseSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  created_at: z.string(),
  status: z.string(),
  referral_code: z.string(),
  referred_by: z.string().nullable().optional(),
  position: z.number().int().nonnegative(),
  premium_code: z.string().nullable().optional(),
  premium_months: z.number().int().nonnegative(),
  already_registered: z.boolean(),
  email_sent: z.boolean(),
  vote_recorded: z.boolean().optional(),
});

const ipCount = new Map<string, { count: number; windowStart: number }>();

function rateLimitOk(ip: string): boolean {
  const now = Date.now();
  const entry = ipCount.get(ip);
  if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW_SECONDS * 1000) {
    ipCount.set(ip, { count: 1, windowStart: now });
    return true;
  }
  if (entry.count >= MAX_SUBMISSIONS_PER_IP) return false;
  entry.count += 1;
  return true;
}

export async function POST(req: NextRequest) {
  try {
    const parsed = signupSchema.safeParse(await req.json());
    if (!parsed.success || parsed.data.website) {
      return NextResponse.json(
        {
          ok: false,
          error: "invalid_payload",
          message: parsed.success
            ? "Please leave the website field empty."
            : parsed.error.issues[0]?.message,
        },
        { status: 422 },
      );
    }

    const { email, name, preferred_theme, ref, referral_code } = parsed.data;
    const referralInput = referral_code ?? ref;

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    if (!rateLimitOk(ip)) {
      return NextResponse.json(
        { ok: false, error: "rate_limited", message: "Too many attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(RATE_LIMIT_WINDOW_SECONDS) } },
      );
    }

    const backend = process.env.HUB_INTERNAL_URL || hubUrl;
    if (!backend || !/^https?:\/\//.test(backend)) {
      if (process.env.NODE_ENV === "production") {
        console.error("[waitlist] HUB_URL not configured — set NEXT_PUBLIC_HUB_URL");
        return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });
      }
      return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });
    }

    const res = await fetch(`${backend.replace(/\/$/, "")}/api/v1/waitlist/signup`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Forwarded-For": ip,
      },
      body: JSON.stringify({ email, name, preferred_theme, referral_code: referralInput }),
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });

    if (!res.ok) {
      console.error(`[waitlist] hub join failed: ${res.status}`);
      if (res.status === 400 || res.status === 422) {
        return NextResponse.json(
          {
            ok: false,
            error: "invalid_payload",
            message: "Please check your email and optional colour vote, then try again.",
          },
          { status: res.status },
        );
      }
      return NextResponse.json(
        {
          ok: false,
          error: res.status === 429 ? "rate_limited" : "storage_error",
          message:
            res.status === 429
              ? "Too many attempts. Please try again later."
              : "Signup is temporarily unavailable. Please try again later.",
        },
        {
          status: res.status === 429 ? 429 : 502,
          ...(res.status === 429
            ? { headers: { "Retry-After": String(RATE_LIMIT_WINDOW_SECONDS) } }
            : {}),
        },
      );
    }

    const body: unknown = await res.json();
    const parsedHub = z.object({ data: hubResponseSchema }).safeParse(body);

    if (!parsedHub.success) {
      console.error("[waitlist] unexpected hub response shape");
      return NextResponse.json({ ok: false, error: "unexpected_response" }, { status: 502 });
    }

    const hubData = parsedHub.data.data;

    const card = {
      ok: true,
      code: hubData.referral_code,
      position: hubData.position,
      referrals: 0,
      referred: Boolean(hubData.referred_by),
      premiumCode: hubData.premium_code ?? "",
      premiumMonths: hubData.premium_months,
      alreadyRegistered: hubData.already_registered,
      emailSent: hubData.email_sent,
      voteRecorded: hubData.vote_recorded ?? false,
    };

    const statusCode = hubData.already_registered ? 200 : 201;
    return NextResponse.json(card, { status: statusCode });
  } catch (error) {
    const malformed = error instanceof SyntaxError;
    return NextResponse.json(
      { ok: false, error: malformed ? "invalid_payload" : "upstream_unavailable" },
      { status: malformed ? 422 : 502 },
    );
  }
}
