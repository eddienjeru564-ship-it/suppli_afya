"use client";

import clsx from "clsx";
import { useActionState, useEffect, useRef, type ReactNode } from "react";
import type { ActionState } from "@/app/admin/actions";
import { Button } from "@/components/ui/Button";

/**
 * A dashboard form: submits to a server action, says what happened next to the button, and
 * clears itself after a successful save when `reset` is set (notes, new payments).
 */
export function StatefulForm({
  action,
  children,
  submit,
  reset,
  className,
}: {
  action: (s: ActionState, fd: FormData) => Promise<ActionState>;
  children: ReactNode;
  submit: string;
  reset?: boolean;
  className?: string;
}) {
  const [state, run, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (reset && state?.ok) ref.current?.reset();
  }, [state, reset]);
  return (
    <form ref={ref} action={run} className={clsx("grid gap-3", className)}>
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="md" disabled={pending}>
          {pending ? "Saving…" : submit}
        </Button>
        {state?.message && (
          <span role={state.ok ? "status" : "alert"} className={clsx("text-[0.88rem]", state.ok ? "text-forest" : "text-clay")}>
            {state.message}
          </span>
        )}
      </div>
    </form>
  );
}

export const adminInput =
  "w-full rounded-xl border border-ink/15 bg-paper px-3.5 py-2.5 text-[0.95rem] text-ink outline-none transition-colors placeholder:text-ink/35 focus:border-forest";

export function AdminField({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={clsx("grid gap-1.5 text-[0.82rem] font-semibold text-ink-soft", className)}>
      {label}
      {children}
    </label>
  );
}
