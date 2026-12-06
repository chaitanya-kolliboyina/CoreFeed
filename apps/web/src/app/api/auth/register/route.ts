import { NextResponse } from "next/server";
import { prisma } from "@repo/db";
import { hashPassword } from "@/lib/password";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "");
    const name = String(body?.name || "").trim();

    if (!EMAIL_RE.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters." },
        { status: 400 }
      );
    }

    const displayName = name || email.split("@")[0];
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true, passwordHash: true },
    });

    if (existing) {
      if (existing.passwordHash) {
        return NextResponse.json(
          { error: "An account with this email already exists. Please sign in instead." },
          { status: 409 }
        );
      }
      // User previously signed in via OAuth without a password — let them set one cleanly
      const passwordHash = hashPassword(password);
      await prisma.user.update({
        where: { id: existing.id },
        data: { passwordHash, ...(name ? { name: displayName } : {}) },
      });
      return NextResponse.json({ created: true, linked: true }, { status: 201 });
    }

    const passwordHash = hashPassword(password);
    await prisma.user.create({
      data: {
        email,
        name: displayName,
        passwordHash,
        image: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(displayName)}`,
      },
    });

    return NextResponse.json({ created: true }, { status: 201 });
  } catch (error) {
    console.error("Registration failed:", error);
    return NextResponse.json(
      { error: "Could not create account. Please try again." },
      { status: 500 }
    );
  }
}
