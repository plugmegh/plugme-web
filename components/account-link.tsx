"use client";

import dynamic from "next/dynamic";
import { use } from "react";
import { browser } from "react-dom";

import { AccountPageLink, SignInLink } from "@/components/header-links";
import { mayHaveSession } from "@/lib/api";

const AccountMenu = dynamic(
  () =>
    import("@/components/account-menu").then(
      (module) => module.AccountMenu,
      () => AccountPageLink,
    ),
  { ssr: false },
);

/**
 * The header's way in. Visitors who cannot have a session get "Sign in" without
 * a request and without the menu's code. Needs a Suspense boundary, because
 * only the browser can tell.
 */
export function AccountLink() {
  use(browser("Cookies show whether someone may be signed in."));

  return mayHaveSession() ? <AccountMenu /> : <SignInLink />;
}
