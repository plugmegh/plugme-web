"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import * as z from "zod/mini";

import { nameSchema } from "@/components/forms/name-schema";
import { showErrors } from "@/components/forms/show-errors";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";
import { api, type ApiError } from "@/lib/api";

const schema = z.object({
  name: nameSchema,
  email: z.string().check(z.trim(), z.email("Enter a valid email address")),
  password: z
    .string()
    .check(
      z.minLength(8, "Use at least 8 characters"),
      z.maxLength(72, "Use 72 characters or fewer"),
    ),
});

type SignUp = z.infer<typeof schema>;

const FIELDS = ["name", "email", "password"] as const;

/**
 * Creates an account, then asks the person to check their email. The backend
 * answers the same whether or not the email has an account, and so does this.
 *
 * `method="post"` keeps the password out of the web address if someone submits
 * before the page has loaded its code.
 */
export function SignUpForm() {
  const [sentTo, setSentTo] = useState<string>();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignUp>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", password: "" },
  });

  async function createAccount(input: SignUp) {
    try {
      await api("/api/register", { method: "POST", body: input });
      setSentTo(input.email);
    } catch (error) {
      showErrors(error as ApiError, FIELDS, setError);
    }
  }

  if (sentTo) {
    return <CheckYourEmail email={sentTo} />;
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={handleSubmit(createAccount)}
      className="flex flex-col gap-5"
    >
      <h1 className="text-2xl font-semibold">Create an account</h1>
      <TextField
        label="Name"
        autoComplete="name"
        error={errors.name?.message}
        {...register("name")}
      />
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...register("email")}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters"
        error={errors.password?.message}
        {...register("password")}
      />
      {errors.root && (
        <p role="alert" className="font-medium text-error">
          {errors.root.message}
        </p>
      )}
      <SubmitButton
        busy={isSubmitting}
        label="Create account"
        busyLabel="Creating account..."
      />
    </form>
  );
}

function CheckYourEmail({ email }: { email: string }) {
  return (
    <div className="flex flex-col gap-4">
      <h1
        ref={(heading) => heading?.focus()}
        tabIndex={-1}
        className="text-2xl font-semibold outline-none"
      >
        Check your email
      </h1>
      <p>
        We sent a message to <strong className="break-words">{email}</strong>.
        Open it and follow the link inside.
      </p>
      <p className="text-muted">
        If you cannot see it, look in your spam folder.
      </p>
    </div>
  );
}
