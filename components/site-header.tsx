import Link from "next/link";

import { siteConfig } from "@/lib/config";

/** Top of every page: the site name, linking home. */
export function SiteHeader() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex w-full max-w-5xl px-4">
        <Link
          href="/"
          className="inline-flex min-h-14 items-center text-xl font-bold text-main"
        >
          {siteConfig.name}
        </Link>
      </div>
    </header>
  );
}
