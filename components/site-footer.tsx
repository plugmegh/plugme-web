import { siteConfig } from "@/lib/config";

/** Bottom of every page: who receives the customer's payment. */
export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <p className="mx-auto w-full max-w-5xl px-4 py-6 text-sm text-muted">
        You pay each merchant directly. {siteConfig.name} never collects your
        money.
      </p>
    </footer>
  );
}
