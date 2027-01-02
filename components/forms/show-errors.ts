import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

import type { ApiError } from "@/lib/api";

/**
 * Shows a failed call in its form: each refused field under its own box, with
 * the first one focused, and anything else as one message for the whole form.
 */
export function showErrors<T extends FieldValues>(
  { fields, message }: ApiError,
  names: readonly Path<T>[],
  setError: UseFormSetError<T>,
) {
  const refused = names.filter((name) => fields[name]);

  if (refused.length === 0) {
    setError("root", { message });
  }

  refused.forEach((name, index) =>
    setError(name, { message: fields[name][0] }, { shouldFocus: index === 0 }),
  );
}
