import { NextResponse } from "next/server";
import { syncCup } from "@/lib/cup/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Scheduled job (Vercel Cron, see vercel.json): creates this week's Crown Cup if needed and
 * advances it. Optional: the app does the same on every cup read, so it works without this.
 * Vercel sends "Authorization: Bearer <CRON_SECRET>"; without CRON_SECRET the job is off.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    await syncCup(new Date());
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not advance the cup" }, { status: 500 });
  }
}
