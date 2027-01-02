import type { Metadata } from "next";

import { AccountDetails } from "./account-details";

export const metadata: Metadata = { title: "Your account" };

export default function AccountPage() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
      <h1 className="text-2xl font-semibold">Your account</h1>
      <AccountDetails />
    </div>
  );
}
