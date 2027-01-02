import * as z from "zod/mini";

/** A person's name, with the same limits as the backend. */
export const nameSchema = z
  .string()
  .check(
    z.trim(),
    z.minLength(1, "Enter your name"),
    z.maxLength(255, "Use 255 characters or fewer"),
  );
