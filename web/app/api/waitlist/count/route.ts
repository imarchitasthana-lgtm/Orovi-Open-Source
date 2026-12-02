import { NextResponse } from "next/server";
import { z } from "zod";
import { hubUrl } from "@/config/env";

/** Count and signup deliberately share the hub's primary store. */
export async function GET() {
  const backend = process.env.HUB_INTERNAL_URL || hubUrl;
  if (!backend || backend === "http://localhost:8000") {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }
  try {
    const response = await fetch(`${backend.replace(/\/$/, "")}/api/v1/waitlist/count`, {
      cache: "no-store", signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error("Count unavailable");
    const parsed = z.object({ data: z.object({ count: z.number().int().nonnegative() }) }).parse(await response.json());
    return NextResponse.json(parsed.data, {
      headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=60" },
    });
  } catch {
    return NextResponse.json({ error: "upstream_unavailable" }, { status: 502 });
  }
}
