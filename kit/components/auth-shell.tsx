import Link from "next/link";
import type { ReactNode } from "react";

// A narrow centred page for sign-in, sign-up and similar forms.
export function AuthShell({ title, siteName, children }: { title: string; siteName: string; children: ReactNode }) {
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-6 px-4 py-12">
      <Link href="/" className="text-center font-display text-2xl font-semibold">
        {siteName}
      </Link>
      <section className="card">
        <h1 className="font-display text-4xl font-semibold">{title}</h1>
        <div className="mt-6">{children}</div>
      </section>
    </main>
  );
}
