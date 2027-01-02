"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import * as z from "zod/mini";

import { nameSchema } from "@/components/forms/name-schema";
import { showErrors } from "@/components/forms/show-errors";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";
import type { ApiError } from "@/lib/api";
import { type Me, saveMe } from "@/lib/me";

const schema = z.object({
  name: nameSchema,
  phone: z.string().check(z.trim()),
});

type Account = z.infer<typeof schema>;

/**
 * Changes the person's name and phone number. The backend checks the number and
 * returns it in international format, which then replaces what was typed.
 */
export function AccountForm({ me }: { me: Me }) {
  const [saved, setSaved] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<Account>({
    resolver: zodResolver(schema),
    defaultValues: toForm(me),
  });

  async function save(input: Account) {
    setSaved(false);

    try {
      reset(toForm(await saveMe(input)));
      setSaved(true);
    } catch (error) {
      showErrors(error as ApiError, ["name", "phone"], setError);
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(save)}
      className="flex flex-col gap-5"
    >
      <TextField
        label="Name"
        autoComplete="name"
        error={errors.name?.message}
        {...register("name")}
      />
      <TextField
        label="Phone number"
        type="tel"
        autoComplete="tel"
        hint="Needed to open a shop. We never use it to sign you in."
        error={errors.phone?.message}
        {...register("phone")}
      />
      {errors.root && (
        <p role="alert" className="font-medium text-error">
          {errors.root.message}
        </p>
      )}
      <SubmitButton busy={isSubmitting} label="Save" busyLabel="Saving..." />
      <p role="status" className="min-h-6 font-medium">
        {saved && !isDirty && "Saved"}
      </p>
    </form>
  );
}

function toForm({ name, phone }: Me): Account {
  return { name, phone: phone ?? "" };
}
