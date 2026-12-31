/**
 * Plain message for a page that failed. It takes no error, so no technical
 * detail can reach the screen.
 *
 * @param onRetry Loads the failed content again.
 */
export function ErrorMessage({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="text-muted">
        We could not load this page. Check your connection and try again.
      </p>
      <button type="button" onClick={onRetry} className="btn-action">
        Try again
      </button>
    </div>
  );
}
