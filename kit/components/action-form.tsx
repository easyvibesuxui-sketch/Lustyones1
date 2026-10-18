"use client";

import { startTransition, useActionState, useEffect, useRef, type ReactNode } from "react";

export type FormState = { error?: string; ok?: string } | null | void;
type Action = (prev: FormState, data: FormData) => Promise<FormState>;

type Props = {
  action: Action;
  submit: string;
  children?: ReactNode;
  className?: string;
  variant?: "btn" | "btn-ghost" | "btn-danger";
  confirm?: string;
  // Empty the fields after a successful submit (forms that add something new).
  resetOnSuccess?: boolean;
};

// A form posting to a Server Action, with the action's error or success message shown under it.
// The submit is sent by hand rather than through React's form action, because React empties
// the fields after every form action, and a visitor who mistyped one field shouldn't lose the rest.
// Without JavaScript the form still posts normally.
export function ActionForm({ action, submit, children, className = "grid gap-4", variant = "btn", confirm, resetOnSuccess }: Props) {
  const [state, run, pending] = useActionState(action, null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnSuccess && state?.ok) form.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={form}
      action={run}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => run(data));
      }}
    >
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className={variant} disabled={pending}>
          {pending ? "Working…" : submit}
        </button>
        {state?.error && (
          <p role="alert" className="text-sm text-danger">
            {state.error}
          </p>
        )}
        {state?.ok && (
          <p role="status" className="text-sm text-ok">
            {state.ok}
          </p>
        )}
      </div>
    </form>
  );
}
