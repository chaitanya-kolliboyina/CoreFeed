import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@repo/db";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const topUsers = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        image: true,
        level: true,
        xp: true,
      },
      orderBy: [
        { level: "desc" },
        { xp: "desc" },
      ],
      take: 20,
    });

    return NextResponse.json(topUsers);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: "Failed to fetch leaderboard", details: err.message },
      { status: 500 }
    );
  }
}
