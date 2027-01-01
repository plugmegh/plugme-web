import Link from "next/link";
import { Suspense } from "react";

import { AccountLink } from "@/components/account-link";
import { siteConfig } from "@/lib/config";

/** Top of every page: the site name, linking home, and the way in or the account menu. */
export function SiteHeader() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4">
        <Link
          href="/"
          className="inline-flex min-h-14 items-center text-xl font-bold text-main"
        >
          {siteConfig.name}
        </Link>
        <Suspense>
          <AccountLink />
        </Suspense>
      </div>
    </header>
  );
}
