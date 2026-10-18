"use client";

import type { ReactNode } from "react";

// A GET form that re-submits itself whenever one of its choices changes, so the page can show
// the updated total. Without JavaScript the visitor presses the update button instead.
export function AutoSubmitForm({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <form
      method="get"
      className={className}
      onChange={(e) => {
        if (e.target instanceof HTMLInputElement && e.target.type === "radio") e.currentTarget.requestSubmit();
      }}
    >
      {children}
    </form>
  );
}
