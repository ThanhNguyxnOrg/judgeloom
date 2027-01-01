import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Navbar } from "@/components/navbar";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F3F1E8" },
    { media: "(prefers-color-scheme: dark)", color: "#0D1B25" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://127.0.0.1:3000"),
  title: {
    default: "JudgeLoom — Online Judge Platform",
    template: "%s | JudgeLoom",
  },
  description:
    "Full-stack competitive programming online judge with sandboxed execution, immutable packages, live WebSocket verdicts, and rated contests.",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-16.png", type: "image/png", sizes: "16x16" },
      { url: "/favicon-32.png", type: "image/png", sizes: "32x32" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    title: "JudgeLoom — Online Judge Platform",
    description:
      "Sandboxed competitive programming judge with 8 runtimes, immutable SHA-256 packages, and rated contests.",
    type: "website",
    images: [{ url: "/social-preview.png", width: 1280, height: 640, alt: "JudgeLoom" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "JudgeLoom — Online Judge Platform",
    description:
      "Sandboxed competitive programming judge with 8 runtimes, immutable SHA-256 packages, and rated contests.",
    images: ["/social-preview.png"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>
          <Navbar />
          <main className="mx-auto min-h-[calc(100dvh-3.5rem)] max-w-7xl px-4 py-8 sm:px-6">
            {children}
          </main>
          <footer className="border-t border-[var(--border)] bg-[var(--surface)]/50 pb-[env(safe-area-inset-bottom)]">
            <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-2 px-4 py-6 text-xs text-[var(--fg-muted)] sm:flex-row sm:items-center sm:px-6">
              <p>JudgeLoom — AGPL-3.0 open-source online judge</p>
              <p>Django control plane and sandboxed Go worker</p>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
