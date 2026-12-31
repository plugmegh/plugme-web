"use client";

import { ErrorMessage } from "@/components/error-message";
import { siteConfig } from "@/lib/config";

import "./globals.css";

/** Replaces the whole document when the layout itself fails. */
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <title>{siteConfig.name}</title>
        <main className="flex flex-1 flex-col px-4 py-8">
          <ErrorMessage onRetry={retry} />
        </main>
      </body>
    </html>
  );
}
