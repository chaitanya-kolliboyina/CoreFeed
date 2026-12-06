import { NextAuthOptions } from "next-auth";
import GithubProvider from "next-auth/providers/github";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { prisma } from "@repo/db";
import { verifyPassword } from "./password";

function isRealSecret(val?: string): boolean {
  if (!val) return false;
  const lower = val.trim().toLowerCase();
  if (lower.length < 8) return false;
  return (
    !lower.includes("dummy") &&
    !lower.includes("your_") &&
    !lower.includes("placeholder") &&
    !lower.includes("changeme")
  );
}

export const isDevSandboxEnabled =
  process.env.NODE_ENV !== "production" || process.env.ENABLE_DEV_SANDBOX === "true";

export const isGithubOAuthConfigured =
  isRealSecret(process.env.GITHUB_ID) && isRealSecret(process.env.GITHUB_SECRET);

export const isGoogleOAuthConfigured =
  isRealSecret(process.env.GOOGLE_CLIENT_ID) && isRealSecret(process.env.GOOGLE_CLIENT_SECRET);

const providers: NextAuthOptions["providers"] = [
  GithubProvider({
    clientId: process.env.GITHUB_ID || "dummy-github-id",
    clientSecret: process.env.GITHUB_SECRET || "dummy-github-secret",
    allowDangerousEmailAccountLinking: true,
  }),
  GoogleProvider({
    clientId: process.env.GOOGLE_CLIENT_ID || "dummy-google-id",
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || "dummy-google-secret",
    allowDangerousEmailAccountLinking: true,
  }),
  CredentialsProvider({
    id: "email-password",
    name: "Email & Password",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      const email = String(credentials?.email || "").trim().toLowerCase();
      const password = String(credentials?.password || "");
      if (!email || !password) return null;

      const user = await prisma.user.findUnique({
        where: { email },
        select: {
          id: true,
          email: true,
          name: true,
          image: true,
          passwordHash: true,
        },
      });

      if (!user || !user.passwordHash) return null;
      if (!verifyPassword(password, user.passwordHash)) return null;

      return {
        id: user.id,
        email: user.email,
        name: user.name,
        image: user.image,
      };
    },
  }),
];

if (isDevSandboxEnabled) {
  providers.push(
    CredentialsProvider({
      id: "dev-sandbox",
      name: "Dev Sandbox",
      credentials: {
        email: { label: "Email", type: "email", placeholder: "test@example.com" },
        name: { label: "Name", type: "text", placeholder: "Test User" },
      },
      async authorize(credentials) {
        const email = (credentials?.email || "sandbox@example.com").trim().toLowerCase();
        const name = (credentials?.name || "Dev Sandbox").trim();

        const user = await prisma.user.upsert({
          where: { email },
          update: {},
          create: {
            email,
            name,
            image: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(name)}`,
          },
        });

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
        };
      },
    })
  );
}

export const authOptions: NextAuthOptions = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  adapter: PrismaAdapter(prisma as any),
  providers,
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) {
        token.sub = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub || "";
      }
      return session;
    },
  },
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
    error: "/login",
    newUser: "/onboarding",
  },
  secret: process.env.NEXTAUTH_SECRET || "dummy-nextauth-secret-for-build",
};
