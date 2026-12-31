import Link from "next/link";

/** Shown inside the layout for an address that does not exist. */
export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
      <h1 className="text-2xl font-semibold">We could not find that page</h1>
      <p className="text-muted">
        The link may be old, or the address may have a typing mistake.
      </p>
      <Link href="/" className="btn-action">
        Go to the home page
      </Link>
    </div>
  );
}
