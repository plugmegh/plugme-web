"use client";

import Link from "next/link";
import { type FocusEvent, useEffect, useId, useRef, useState } from "react";

import { AccountPageLink, SignInLink } from "@/components/header-links";
import { api, ApiError } from "@/lib/api";
import { siteConfig } from "@/lib/config";
import { useMe } from "@/lib/me";

const ITEM =
  "flex min-h-11 w-full cursor-pointer items-center px-4 text-left hover:underline";

/** Shows who is signed in, or "Sign in". Stays empty until that is known. */
export function AccountMenu() {
  const { data: me, isError } = useMe();

  if (me) {
    return <Menu name={me.name} />;
  }

  if (isError) {
    return <AccountPageLink />;
  }

  return me === null && <SignInLink />;
}

function Menu({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) {
      return;
    }

    function closeFromOutside({ target }: PointerEvent) {
      if (!menu.current?.contains(target as Node)) {
        setOpen(false);
      }
    }

    function closeWithEscape({ key }: KeyboardEvent) {
      if (key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    }

    document.addEventListener("pointerdown", closeFromOutside);
    document.addEventListener("keydown", closeWithEscape);

    return () => {
      document.removeEventListener("pointerdown", closeFromOutside);
      document.removeEventListener("keydown", closeWithEscape);
    };
  }, [open]);

  function closeWhenFocusLeaves({ relatedTarget }: FocusEvent) {
    if (relatedTarget && !menu.current?.contains(relatedTarget)) {
      setOpen(false);
    }
  }

  return (
    <div ref={menu} onBlur={closeWhenFocusLeaves} className="relative min-w-0">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className="flex min-h-11 max-w-full cursor-pointer items-center gap-2 font-semibold text-main"
      >
        <span className="max-w-48 truncate">{name}</span>{" "}
        <span className="sr-only">account menu</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 12 8"
          className="w-3 shrink-0 fill-none stroke-current stroke-2"
        >
          <path d="m1 1 5 5 5-5" />
        </svg>
      </button>
      <div
        id={panelId}
        hidden={!open}
        className="absolute right-0 z-10 w-56 rounded-md border border-border bg-background py-1 shadow-lg"
      >
        <Link href="/account" onClick={() => setOpen(false)} className={ITEM}>
          Your account
        </Link>
        <SignOutButton />
      </div>
    </div>
  );
}

/** Leaves with a full page load, so nothing about the person stays in memory. */
function SignOutButton() {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setBusy(true);
    setFailed(false);

    try {
      await api("/api/logout", { method: "POST" });
    } catch (error) {
      if ((error as ApiError).kind !== "signed-out") {
        setBusy(false);
        setFailed(true);

        return;
      }
    }

    window.location.assign(siteConfig.url);
  }

  return (
    <>
      <button type="button" disabled={busy} onClick={signOut} className={ITEM}>
        {busy ? "Signing out..." : "Sign out"}
      </button>
      {failed && (
        <p role="alert" className="px-4 pb-2 text-sm font-medium text-error">
          You are still signed in. Check your connection and try again.
        </p>
      )}
    </>
  );
}
