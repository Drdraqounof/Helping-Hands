"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import type { FormState } from "./actions";

export const inputClass =
  "mt-2 w-full rounded-md border border-black/15 bg-white px-4 py-3 text-lg font-normal outline-none focus:border-brand-red focus:ring-2 focus:ring-brand-red/20";

// Form for admin editors. Submits without React's automatic form reset, so a
// validation error doesn't wipe what the owner typed. Shows saving/saved/error.
export default function AdminForm({
  action,
  children,
  submitLabel = "Save changes",
  resetOnSave = false,
  className = "",
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  children: React.ReactNode;
  submitLabel?: string;
  resetOnSave?: boolean;
  className?: string;
}) {
  const [state, dispatch, pending] = useActionState(action, { status: "idle" });
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnSave && state.status === "saved") formRef.current?.reset();
  }, [state, resetOnSave]);

  return (
    <form
      ref={formRef}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => dispatch(fd));
      }}
      className={`grid gap-5 ${className}`}
    >
      {children}
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-accent px-7 py-3 text-lg transition-colors hover:bg-accent-hover disabled:opacity-60"
        >
          {pending ? "Saving…" : submitLabel}
        </button>
        {!pending && state.status !== "idle" && (
          <p
            key={state.at}
            role={state.status === "error" ? "alert" : "status"}
            className={`text-lg ${state.status === "error" ? "text-brand-red" : "text-green-700"}`}
          >
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
