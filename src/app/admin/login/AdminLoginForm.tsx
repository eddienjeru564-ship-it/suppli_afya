"use client";

import { useActionState } from "react";
import { requestAdminLink, type ActionState } from "@/app/admin/actions";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

export function AdminLoginForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(requestAdminLink, null);
  if (state?.ok)
    return (
      <p role="status" className="mt-8 rounded-xl bg-sage-soft px-4 py-3 text-[0.95rem] leading-relaxed text-forest">
        {state.message}
      </p>
    );
  return (
    <form action={action} className="mt-8 grid gap-5" noValidate>
      <Field label="Work email" name="email" type="email" autoComplete="email" inputMode="email" required error={state?.ok === false ? state.message : null} />
      <Button type="submit" size="lg" disabled={pending} className="w-full" arrow>
        {pending ? "Sending…" : "Email me a sign-in link"}
      </Button>
    </form>
  );
}
