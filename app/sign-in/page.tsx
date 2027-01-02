import type { Metadata } from "next";
import Link from "next/link";

import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
      <SignInForm />
      <p>
        New here?{" "}
        <Link href="/sign-up" className="font-semibold text-main underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
