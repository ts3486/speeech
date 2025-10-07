import "@/styles/globals.css";
import type { Metadata } from "next";
import { ReactNode } from "react";

import { Providers } from "./providers";
import { AppHeader } from "@/components/app-header";

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? "SpeakRate";

export const metadata: Metadata = {
  title: APP_NAME,
  description:
    "Practice speaking, receive real-time coaching, and get rubric-based feedback powered by AI.",
  manifest: "/manifest.webmanifest"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-background text-foreground antialiased">
        <Providers>
          <AppHeader />
          <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-b from-background via-background to-muted/30">
            {children}
          </div>
        </Providers>
      </body>
    </html>
  );
}
