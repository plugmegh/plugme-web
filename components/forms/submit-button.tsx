type SubmitButtonProps = {
  busy: boolean;
  label: string;
  busyLabel: string;
};

/** Sends its form once. While busy it cannot be pressed again and says so. */
export function SubmitButton({ busy, label, busyLabel }: SubmitButtonProps) {
  return (
    <button type="submit" disabled={busy} className="btn-action w-full">
      {busy ? busyLabel : label}
    </button>
  );
}
