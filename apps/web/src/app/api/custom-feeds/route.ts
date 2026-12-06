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
    const feeds = await prisma.customFeed.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(feeds);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: "Failed to fetch custom feeds", details: err.message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { name, domain, region, query } = await request.json();
    const cleanName = typeof name === "string" ? name.trim() : "";

    if (!cleanName || cleanName.length > 40) {
      return NextResponse.json(
        { error: "Custom feed name must be between 1 and 40 characters." },
        { status: 400 }
      );
    }

    const created = await prisma.customFeed.create({
      data: {
        userId: session.user.id,
        name: cleanName,
        domain: typeof domain === "string" && domain.trim() ? domain.trim() : null,
        region: typeof region === "string" && region !== "All" ? region.trim() : null,
        query: typeof query === "string" && query.trim() ? query.trim() : null,
      },
    });

    return NextResponse.json(created);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: "Failed to create custom feed", details: err.message },
      { status: 500 }
    );
  }
}
