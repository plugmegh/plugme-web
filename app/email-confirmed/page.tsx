import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Confirm your email" };

/** Where the emailed confirmation link ends, with `status` set by the backend. */
export default function EmailConfirmedPage({
  searchParams,
}: PageProps<"/email-confirmed">) {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-start gap-4">
      <Suspense fallback={<p>Checking your link...</p>}>
        <Result searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Result({
  searchParams,
}: Pick<PageProps<"/email-confirmed">, "searchParams">) {
  const { status } = await searchParams;
  const confirmed = status === "ok";

  return (
    <>
      <h1 className="text-2xl font-semibold">
        {confirmed ? "Your email is confirmed" : "This link has expired"}
      </h1>
      <p>
        {confirmed
          ? "You can now sign in."
          : "Confirmation links work for 24 hours. Sign in, and you can send yourself a new one."}
      </p>
      <Link href="/sign-in" className="btn-action">
        Sign in
      </Link>
    </>
  );
}
