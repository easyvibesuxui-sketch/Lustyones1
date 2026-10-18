import Link from "next/link";
import { getUser } from "@/lib/auth";
import type { Settings } from "@/lib/settings";

export function SiteHeader({ s }: { s: Settings }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4">
        <Link href="/" className="truncate font-display text-2xl font-semibold">
          {s.site_name}
        </Link>
        <HeaderLinks />
      </div>
    </header>
  );
}

async function HeaderLinks() {
  const user = await getUser();
  if (!user)
    return (
      <nav className="flex items-center gap-2">
        <Link href="/login" className="btn-ghost min-h-10 px-4">
          Sign in
        </Link>
        <Link href="/join" className="btn min-h-10 px-4">
          Join
        </Link>
      </nav>
    );
  return (
    <nav className="flex items-center gap-2">
      {user.role === "creator" && (
        <Link href="/studio" className="btn min-h-10 px-4">
          Studio
        </Link>
      )}
      <Link href="/account" className="btn-ghost min-h-10 px-4">
        Account
      </Link>
    </nav>
  );
}

export function SiteFooter({ s }: { s: Settings }) {
  return (
    <footer className="mt-20 border-t border-line">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-10 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {s.site_name}. Adults only (18+).
          {s.descriptor && <> Charges appear as “{s.descriptor}”.</>}
        </p>
        <nav className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/legal#terms" className="hover:text-text">
            Terms
          </Link>
          <Link href="/legal#privacy" className="hover:text-text">
            Privacy
          </Link>
          <Link href="/records" className="hover:text-text">
            18 U.S.C. 2257
          </Link>
          <Link href="/report" className="hover:text-text">
            Report content
          </Link>
          {s.support_email && (
            <a href={`mailto:${s.support_email}`} className="hover:text-text">
              Support
            </a>
          )}
        </nav>
      </div>
    </footer>
  );
}

export function LockIcon({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
