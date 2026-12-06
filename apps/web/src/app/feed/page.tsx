import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@repo/db";
import FeedView from "./FeedView";

export default async function FeedPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      xp: true,
      level: true,
      currentStreak: true,
      longestStreak: true,
      layoutDensity: true,
      _count: {
        select: {
          interests: true,
        },
      },
    },
  });

  if (!user) {
    redirect("/login");
  }

  // First-time users without topics are routed straight to onboarding
  if (user._count.interests === 0) {
    redirect("/onboarding");
  }

  return (
    <main className="min-h-screen bg-[#0B0E14] text-slate-100">
      <FeedView
        initialUser={{
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          xp: user.xp,
          level: user.level,
          currentStreak: user.currentStreak,
          longestStreak: user.longestStreak,
          layoutDensity: user.layoutDensity,
        }}
      />
    </main>
  );
}
