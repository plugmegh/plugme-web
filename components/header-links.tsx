"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const LINK = "inline-flex min-h-11 items-center font-semibold text-main";

const PAGES_TO_LEAVE = ["/sign-in", "/sign-up", "/email-confirmed"];

/** Leads to sign-in, and from there back to the current page. */
export function SignInLink() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const page = search ? `${pathname}?${search}` : pathname;

  return (
    <Link
      href={
        PAGES_TO_LEAVE.includes(pathname)
          ? "/sign-in"
          : `/sign-in?next=${encodeURIComponent(page)}`
      }
      className={LINK}
    >
      Sign in
    </Link>
  );
}

/** Stands in for the menu when it is not known who is signed in. */
export function AccountPageLink() {
  return (
    <Link href="/account" className={LINK}>
      Account
    </Link>
  );
}
