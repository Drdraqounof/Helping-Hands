"use client";

import { useFormStatus } from "react-dom";

// Submit button for a <form action={serverAction}>, with an optional "Are you sure?" prompt.
export default function ConfirmButton({
  children,
  confirm,
  className = "",
  label,
}: {
  children: React.ReactNode;
  confirm?: string;
  className?: string;
  label?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={label}
      title={label}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className={`rounded-lg border border-black/20 px-4 py-2 text-base hover:bg-panel disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}
