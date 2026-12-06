import { describe, it, expect } from "vitest";
import { authOptions } from "../src/lib/auth";
import { hashPassword, verifyPassword } from "../src/lib/password";

describe("NextAuth Configuration", () => {
  it("should have Prisma adapter configured", () => {
    expect(authOptions.adapter).toBeDefined();
  });

  it("should configure GitHub, Google, Email/Password, and Dev Sandbox providers", () => {
    expect(authOptions.providers).toBeDefined();
    // NextAuth v4 merges provider.options.id over provider.id at runtime
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const providerIds = authOptions.providers.map((p: any) => p.options?.id || p.id);
    expect(providerIds).toContain("github");
    expect(providerIds).toContain("google");
    expect(providerIds).toContain("email-password");
    expect(providerIds).toContain("dev-sandbox");
  });

  it("should redirect new users to onboarding and auth errors to /login", () => {
    expect(authOptions.pages?.newUser).toBe("/onboarding");
    expect(authOptions.pages?.error).toBe("/login");
  });

  it("should hash and verify passwords securely with per-user salts", () => {
    const hash1 = hashPassword("SuperSecret123!");
    const hash2 = hashPassword("SuperSecret123!");
    expect(hash1).not.toBe(hash2);
    expect(verifyPassword("SuperSecret123!", hash1)).toBe(true);
    expect(verifyPassword("WrongPassword1!", hash1)).toBe(false);
    expect(verifyPassword("SuperSecret123!", "malformed-hash")).toBe(false);
  });
});
