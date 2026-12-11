import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "CoreFeed — Technical Intelligence Across Engineering & Applied Science",
  description:
    "Read real engineering blogs and peer-reviewed scientific publications across AI & Systems, Silicon, Energy & Chemistry, Bioengineering, and Frontier Sciences — zero login required to browse.",
  applicationName: "CoreFeed",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "CoreFeed",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF9F6" },
    { media: "(prefers-color-scheme: dark)", color: "#0E1116" },
  ],
  width: "device-width",
  initialScale: 1,
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('corefeed-editorial-theme');if(t==='dark'){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}else{document.documentElement.classList.remove('dark');document.documentElement.style.colorScheme='light';}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        className={`${inter.className} bg-[#FAF9F6] dark:bg-[#0E1116] text-stone-900 dark:text-slate-100 min-h-screen antialiased transition-colors`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
