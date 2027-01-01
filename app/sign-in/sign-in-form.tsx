"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod/mini";

import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";
import { api, ApiError } from "@/lib/api";
import { nextDestination } from "@/lib/next-destination";

const schema = z.object({
  email: z.string().check(z.trim(), z.email("Enter a valid email address")),
  password: z.string().check(z.minLength(1, "Enter your password")),
});

type SignIn = z.infer<typeof schema>;

/**
 * Signs in and goes to the page named by `next` in the address.
 *
 * It leaves with a full page load, so nothing from before stays in memory, and
 * takes the place of this page in the history. `method="post"` keeps the
 * password out of the web address if someone submits before the page has loaded
 * its code.
 */
export function SignInForm() {
  const {
    register,
    handleSubmit,
    resetField,
    setError,
    setFocus,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<SignIn>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  async function signIn(input: SignIn) {
    try {
      await api("/api/login", { method: "POST", body: input });
    } catch (error) {
      showError(error as ApiError);

      return;
    }

    const next = new URLSearchParams(window.location.search).get("next");
    window.location.replace(nextDestination(next));
  }

  function showError({ kind, fields, message }: ApiError) {
    if (kind === "validation") {
      resetField("password");
      setFocus("password");
    }

    setError("root", {
      message:
        kind === "too-many-tries"
          ? "Too many tries. Wait 30 minutes or reset your password."
          : (Object.values(fields)[0]?.[0] ?? message),
    });
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={handleSubmit(signIn)}
      className="flex flex-col gap-5"
    >
      <h1 className="text-2xl font-semibold">Sign in</h1>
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
        autoComplete="current-password"
        error={errors.password?.message}
        {...register("password")}
      />
      {errors.root && (
        <p role="alert" className="font-medium text-error">
          {errors.root.message}
        </p>
      )}
      <SubmitButton
        busy={isSubmitting || isSubmitSuccessful}
        label="Sign in"
        busyLabel="Signing in..."
      />
    </form>
  );
}
