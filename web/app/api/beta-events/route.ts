import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { BETA_SOURCES } from "@/lib/marketing/beta-source";

// Bounded, anonymous diagnostics in existing server logs; no emails, URL queries or cookies.
const schema = z
  .object({
    event: z.enum(["view", "submit", "success", "duplicate", "error"]),
    source: z.enum(BETA_SOURCES),
  })
  .strict();
const budgets = new Map<string, { start: number; count: number }>();
export async function POST(request: NextRequest) {
  const raw = await request.text();
  if (raw.length > 256) return new NextResponse(null, { status: 413 });
  let value;
  try {
    value = schema.safeParse(JSON.parse(raw));
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  if (!value.success) return new NextResponse(null, { status: 400 });
  const now = Date.now();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const budget = budgets.get(ip);
  if (budget && now - budget.start < 60_000 && budget.count >= 30)
    return new NextResponse(null, { status: 429 });
  if (!budget || now - budget.start >= 60_000) {
    if (budgets.size >= 2000) budgets.clear();
    budgets.set(ip, { start: now, count: 1 });
  } else budget.count += 1;
  console.info(
    JSON.stringify({ category: "beta_funnel", version: "email-first-v1", ...value.data }),
  );
  return new NextResponse(null, { status: 204 });
}
