import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { syncLiveFeeds } from "@/lib/ingest";

export const maxDuration = 60;

const MANUAL_COOLDOWN_MS = 2 * 60 * 1000; // 2 minutes between manual syncs
let lastManualSyncAt = 0;

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  // Allow Vercel Cron with CRON_SECRET, or authenticated users in dev/manual hits
  if (cronSecret) {
    if (authHeader !== `Bearer ${cronSecret}`) {
      const session = await getServerSession(authOptions);
      if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }
  } else {
    const session = await getServerSession(authOptions);
    const isVercelCron = request.headers.get("x-vercel-cron") === "1";
    if (!session?.user?.id && !isVercelCron) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const result = await syncLiveFeeds(30);
    lastManualSyncAt = Date.now();
    return NextResponse.json({ ok: true, ...result });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: "Feed sync failed", details: err.message },
      { status: 500 }
    );
  }
}

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = Date.now();
  if (now - lastManualSyncAt < MANUAL_COOLDOWN_MS) {
    const retryAfterSec = Math.ceil((MANUAL_COOLDOWN_MS - (now - lastManualSyncAt)) / 1000);
    return NextResponse.json({
      ok: true,
      cached: true,
      retryAfterSec,
      syncedAt: new Date(lastManualSyncAt).toISOString(),
    });
  }

  try {
    const result = await syncLiveFeeds(30);
    lastManualSyncAt = Date.now();
    return NextResponse.json({ ok: true, cached: false, ...result });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: "Feed sync failed", details: err.message },
      { status: 500 }
    );
  }
}
