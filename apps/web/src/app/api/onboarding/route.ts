import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@repo/db";
import { authOptions } from "../../../lib/auth";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const body = await req.json();
    const coreTags: string[] = Array.isArray(body.coreTags)
      ? body.coreTags
      : Array.isArray(body.tags)
      ? body.tags
      : [];
    const learningTags: string[] = Array.isArray(body.learningTags)
      ? body.learningTags
      : [];
    const dailyGoal =
      typeof body.dailyGoal === "number" && body.dailyGoal >= 1 && body.dailyGoal <= 20
        ? Math.round(body.dailyGoal)
        : undefined;

    if (coreTags.length === 0 && learningTags.length === 0) {
      return new NextResponse("Select at least one topic", { status: 400 });
    }

    // Build deduplicated UserTag rows; if a tag is in both, "learning" takes priority
    const tagIntentMap = new Map<string, "core" | "learning">();
    for (const id of coreTags) tagIntentMap.set(id, "core");
    for (const id of learningTags) tagIntentMap.set(id, "learning");

    const userId = session.user.id;

    await prisma.$transaction(async (tx) => {
      await tx.userTag.deleteMany({ where: { userId } });
      await tx.userTag.createMany({
        data: Array.from(tagIntentMap.entries()).map(([tagId, intent]) => ({
          userId,
          tagId,
          intent,
        })),
        skipDuplicates: true,
      });

      if (dailyGoal !== undefined) {
        await tx.user.update({
          where: { id: userId },
          data: { dailyGoal },
        });
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Onboarding error:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
