"use client";

import { ErrorMessage } from "@/components/error-message";

/** Shown inside the layout when a page fails. */
export default function PageError({ retry }: { retry: () => void }) {
  return <ErrorMessage onRetry={retry} />;
}
