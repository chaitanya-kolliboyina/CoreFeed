"use client";

import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2, Sparkles } from "lucide-react";
import { CoreFeedMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeProvider";

interface LoginFormProps {
  allowDevSandbox: boolean;
  hasGithubOAuth: boolean;
  hasGoogleOAuth: boolean;
  initialError?: string | null;
  callbackUrl?: string;
}

function formatAuthError(code?: string | null): string | null {
  if (!code) return null;
  switch (code) {
    case "OAuthAccountNotLinked":
      return "This email is already registered with another sign-in method. Sign in with your original method or email & password.";
    case "OAuthSignin":
    case "OAuthCallback":
      return "OAuth sign-in could not complete. Check the provider callback URL or sign in with Email & Password below.";
    case "AccessDenied":
      return "Access was cancelled or denied by the authentication provider.";
    case "CredentialsSignin":
      return "Invalid email or password. Please check your credentials or create an account.";
    case "Configuration":
      return "Authentication provider is not configured for this environment. Use Email & Password below.";
    default:
      return `Sign-in failed (${code}). Please try again or use Email & Password.`;
  }
}

export default function LoginForm({
  allowDevSandbox,
  hasGithubOAuth,
  hasGoogleOAuth,
  initialError = null,
  callbackUrl = "/feed",
}: LoginFormProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(formatAuthError(initialError));
  const [busyProvider, setBusyProvider] = useState<string | null>(null);

  const safeCallback =
    callbackUrl && callbackUrl.startsWith("/") ? callbackUrl : "/feed";

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      setError("Please enter both your email and password.");
      return;
    }

    setBusyProvider("email-password");
    try {
      if (mode === "signup") {
        const regRes = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            email: trimmedEmail,
            password,
          }),
        });
        const regData = await regRes.json().catch(() => ({}));
        if (!regRes.ok) {
          setError(regData.error || "Could not create account.");
          setBusyProvider(null);
          return;
        }
      }

      const result = await signIn("email-password", {
        email: trimmedEmail,
        password,
        callbackUrl: safeCallback,
        redirect: false,
      });

      if (!result || result.error) {
        setError(formatAuthError(result?.error || "CredentialsSignin"));
        setBusyProvider(null);
        return;
      }

      window.location.assign(result.url || safeCallback);
    } catch {
      setError("Network error while signing in. Please try again.");
      setBusyProvider(null);
    }
  };

  const handleOAuth = async (provider: "github" | "google") => {
    setError(null);
    setBusyProvider(provider);
    try {
      await signIn(provider, { callbackUrl: safeCallback });
    } catch {
      setError("Could not start OAuth sign-in. Try Email & Password instead.");
      setBusyProvider(null);
    }
  };

  const handleDevSandbox = async () => {
    setError(null);
    setBusyProvider("dev-sandbox");
    try {
      const result = await signIn("dev-sandbox", {
        email: "sandbox@example.com",
        name: "Dev Sandbox",
        callbackUrl: safeCallback,
        redirect: false,
      });
      if (!result || result.error) {
        setError(formatAuthError(result?.error || "CredentialsSignin"));
        setBusyProvider(null);
        return;
      }
      window.location.assign(result.url || safeCallback);
    } catch {
      setError("Could not enter Dev Sandbox. Check database connectivity.");
      setBusyProvider(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] dark:bg-[#05070B] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[720px] h-[360px] rounded-full bg-sky-500/15 dark:bg-sky-400/12 blur-3xl"
      />
      <div className="absolute top-6 left-6 right-6 flex items-center justify-between z-10">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to home
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href="/explore"
            className="text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline"
          >
            Browse without signing in →
          </Link>
          <ThemeToggle compact />
        </div>
      </div>

      <div className="relative z-10 max-w-md w-full obsidian-glass p-7 sm:p-8 rounded-3xl flex flex-col items-center mt-10">
        <div className="w-11 h-11 rounded-2xl bg-sky-500/10 border border-sky-500/25 text-slate-900 dark:text-white flex items-center justify-center mb-4">
          <CoreFeedMark className="w-6 h-6" />
        </div>

        <h1 className="font-display-tight text-2xl sm:text-[26px] font-bold text-slate-950 dark:text-white mb-1 text-center">
          {mode === "signin" ? "Sign in to CoreFeed" : "Create your CoreFeed account"}
        </h1>
        <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm text-center mb-5">
          Personalize your Core Stack &amp; Skills to Learn, save takeaways, and add custom journals.
        </p>

        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            className="w-full mb-4 flex items-start gap-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-200"
          >
            <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Mode Switcher */}
        <div className="w-full grid grid-cols-2 bg-stone-100 dark:bg-[#0E1116] border border-stone-200 dark:border-[#242B38] p-1 rounded-xl mb-4">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError(null);
            }}
            className={`py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              mode === "signin"
                ? "bg-stone-900 dark:bg-teal-600 text-white"
                : "text-stone-600 dark:text-slate-400 hover:text-stone-950 dark:hover:text-white"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError(null);
            }}
            className={`py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              mode === "signup"
                ? "bg-stone-900 dark:bg-teal-600 text-white"
                : "text-stone-600 dark:text-slate-400 hover:text-stone-950 dark:hover:text-white"
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Email & Password Form */}
        <form onSubmit={handleEmailSubmit} className="w-full space-y-3">
          {mode === "signup" && (
            <div>
              <label className="block text-[11px] font-medium text-stone-600 dark:text-slate-400 mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ada Lovelace"
                autoComplete="name"
                className="w-full bg-[#FAF9F6] dark:bg-[#0E1116] border border-stone-200 dark:border-[#242B38] rounded-xl px-3.5 py-2.5 text-sm text-stone-900 dark:text-white placeholder-stone-400 dark:placeholder-slate-500 focus:outline-none focus:border-teal-600"
              />
            </div>
          )}

          <div>
            <label className="block text-[11px] font-medium text-stone-600 dark:text-slate-400 mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              autoComplete="email"
              className="w-full bg-[#FAF9F6] dark:bg-[#0E1116] border border-stone-200 dark:border-[#242B38] rounded-xl px-3.5 py-2.5 text-sm text-stone-900 dark:text-white placeholder-stone-400 dark:placeholder-slate-500 focus:outline-none focus:border-teal-600"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-stone-600 dark:text-slate-400 mb-1">
              Password {mode === "signup" && <span className="text-stone-400 dark:text-slate-500">(min 8 characters)</span>}
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={mode === "signup" ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                className="w-full bg-[#FAF9F6] dark:bg-[#0E1116] border border-stone-200 dark:border-[#242B38] rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-stone-900 dark:text-white placeholder-stone-400 dark:placeholder-slate-500 focus:outline-none focus:border-teal-600"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 dark:hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={busyProvider !== null}
            className="btn-magnetic w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-full text-sm font-semibold bg-slate-950 dark:bg-white text-white dark:text-slate-950 disabled:opacity-60"
          >
            {busyProvider === "email-password" && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === "signin" ? "Sign In with Email" : "Create Free Account"}
          </button>
        </form>

        {/* OAuth Providers */}
        {(hasGithubOAuth || hasGoogleOAuth) && (
          <div className="w-full mt-4">
            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-[#1E2430]" />
              <span className="flex-shrink mx-3 text-slate-500 text-[11px] uppercase tracking-wider">
                or continue with
              </span>
              <div className="flex-grow border-t border-[#1E2430]" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-2">
              {hasGithubOAuth && (
                <button
                  type="button"
                  disabled={busyProvider !== null}
                  onClick={() => handleOAuth("github")}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-3.5 rounded-xl text-xs font-semibold bg-white text-slate-950 hover:bg-slate-200 transition-colors disabled:opacity-60"
                >
                  {busyProvider === "github" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fillRule="evenodd"
                        clipRule="evenodd"
                        d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.167 6.839 9.49.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.831.092-.646.35-1.086.636-1.336-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.577.688.479C19.138 20.164 22 16.418 22 12c0-5.523-4.477-10-10-10z"
                      />
                    </svg>
                  )}
                  GitHub
                </button>
              )}

              {hasGoogleOAuth && (
                <button
                  type="button"
                  disabled={busyProvider !== null}
                  onClick={() => handleOAuth("google")}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-3.5 rounded-xl text-xs font-semibold bg-[#181D29] border border-[#252C3B] text-white hover:bg-[#1E2433] transition-colors disabled:opacity-60"
                >
                  {busyProvider === "google" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-6.887 4.114-4.807 0-8.665-3.87-8.665-8.63 0-4.757 3.858-8.63 8.665-8.63 2.14 0 3.996.793 5.4 2.115l3.107-3.107C17.997 1.411 15.35 0 12.24 0 6.136 0 1.14 4.966 1.14 11.02c0 6.052 4.996 11.018 11.1 11.018 6.368 0 10.63-4.476 10.63-10.823 0-.73-.08-1.409-.226-1.93H12.24z" />
                    </svg>
                  )}
                  Google
                </button>
              )}
            </div>
          </div>
        )}

        {allowDevSandbox && (
          <div className="w-full mt-4">
            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-[#1E2430]" />
              <span className="flex-shrink mx-3 text-slate-500 text-[10px] uppercase tracking-wider">
                local dev only
              </span>
              <div className="flex-grow border-t border-[#1E2430]" />
            </div>

            <button
              type="button"
              disabled={busyProvider !== null}
              onClick={handleDevSandbox}
              className="w-full mt-1.5 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 hover:bg-indigo-500/25 hover:text-white transition-colors disabled:opacity-60"
            >
              {busyProvider === "dev-sandbox" ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              Enter Dev Sandbox
            </button>
          </div>
        )}

        <p className="text-[11px] text-slate-500 mt-5 text-center">
          New accounts pick topics once, then go straight into their feed.
        </p>
      </div>
    </div>
  );
}
