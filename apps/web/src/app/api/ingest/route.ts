import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@repo/db";
import { syncLiveFeeds, SyncTier } from "@/lib/ingest";

function parseQueryTier(url: string): SyncTier {
  const raw = (new URL(url).searchParams.get("tier") || "all").toLowerCase();
  if (raw === "fast" || raw === "daily" || raw === "standard") return raw;
  return "all";
}

export const maxDuration = 60;

const MANUAL_COOLDOWN_MS = 25 * 1000; // 25s gentle guard against rapid double-clicks
let lastManualSyncAt = 0;

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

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
    const tier = parseQueryTier(request.url);
    const result = await syncLiveFeeds(90, tier);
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

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const force = searchParams.get("force") === "true";

  const now = Date.now();
  if (!force && now - lastManualSyncAt < MANUAL_COOLDOWN_MS) {
    const totalPostsInDb = await prisma.post.count();
    const retryAfterSec = Math.ceil((MANUAL_COOLDOWN_MS - (now - lastManualSyncAt)) / 1000);
    return NextResponse.json({
      ok: true,
      cached: true,
      postsCreated: 0,
      totalPostsInDb,
      retryAfterSec,
      syncedAt: new Date(lastManualSyncAt).toISOString(),
    });
  }

  try {
    const tier = parseQueryTier(request.url);
    const result = await syncLiveFeeds(90, tier);
    lastManualSyncAt = Date.now();
    const totalPostsInDb = await prisma.post.count();
    return NextResponse.json({
      ok: true,
      cached: false,
      totalPostsInDb,
      ...result,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: "Feed sync failed", details: err.message },
      { status: 500 }
    );
  }
}
