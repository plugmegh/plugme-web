"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { api, ApiError } from "@/lib/api";
import { useMe } from "@/lib/me";

import { AccountForm } from "./account-form";

/**
 * The signed-in person's details. Signed-out visitors go to sign-in and back.
 *
 * The form starts again when the person changes. Otherwise it would offer one
 * person's details to another who signed in from a different tab.
 */
export function AccountDetails() {
  const { data: me, isError, refetch } = useMe();
  const router = useRouter();
  const signedOut = me === null;

  useEffect(() => {
    if (signedOut) {
      router.replace("/sign-in?next=/account");
    }
  }, [signedOut, router]);

  if (me) {
    return (
      <>
        {!me.email_confirmed && <ConfirmEmailNotice />}
        <dl>
          <div>
            <dt className="text-sm text-muted">Email</dt>
            <dd className="break-words">{me.email}</dd>
          </div>
        </dl>
        <AccountForm key={me.email} me={me} />
      </>
    );
  }

  if (isError) {
    return (
      <div role="alert" className="flex flex-col items-start gap-4">
        <p>
          We could not load your account. Check your connection and try again.
        </p>
        <button type="button" onClick={() => refetch()} className="btn-action">
          Try again
        </button>
      </div>
    );
  }

  return <p className="text-muted">Loading your account...</p>;
}

function ConfirmEmailNotice() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");

  async function sendAgain() {
    setBusy(true);
    setResult("");

    try {
      await api("/api/email/verification-notification", { method: "POST" });
      setResult("We sent you a new link. Check your email.");
    } catch (error) {
      setResult((error as ApiError).message);
    }

    setBusy(false);
  }

  return (
    <section className="flex flex-col items-start gap-3 rounded-md border border-border p-4">
      <h2 className="font-semibold">Confirm your email</h2>
      <p>Follow the link we sent you. If you cannot find it, send a new one.</p>
      <button
        type="button"
        disabled={busy}
        onClick={sendAgain}
        className="btn-action"
      >
        {busy ? "Sending..." : "Send again"}
      </button>
      <p role="status" className="font-medium">
        {result}
      </p>
    </section>
  );
}
