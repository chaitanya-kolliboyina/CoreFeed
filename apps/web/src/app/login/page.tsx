import { getServerSession } from "next-auth/next";
import { redirect } from "next/navigation";
import {
  authOptions,
  isDevSandboxEnabled,
  isGithubOAuthConfigured,
  isGoogleOAuthConfigured,
} from "@/lib/auth";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: { error?: string; callbackUrl?: string };
}) {
  const session = await getServerSession(authOptions);
  if (session?.user?.id) {
    redirect("/feed");
  }

  return (
    <LoginForm
      allowDevSandbox={isDevSandboxEnabled}
      hasGithubOAuth={isGithubOAuthConfigured}
      hasGoogleOAuth={isGoogleOAuthConfigured}
      initialError={searchParams?.error || null}
      callbackUrl={searchParams?.callbackUrl || "/feed"}
    />
  );
}
