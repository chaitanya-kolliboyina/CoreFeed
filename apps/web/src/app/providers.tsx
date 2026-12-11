"use client";

import { SessionProvider } from "next-auth/react";
import PwaRegistrar from "@/components/PwaRegistrar";
import { ThemeProvider } from "@/components/ThemeProvider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <ThemeProvider>
        <PwaRegistrar />
        {children}
      </ThemeProvider>
    </SessionProvider>
  );
}
