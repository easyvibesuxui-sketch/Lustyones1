"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  ["/studio", "Overview"],
  ["/studio/posts", "Posts"],
  ["/studio/fans", "Fans"],
  ["/studio/memberships", "Memberships"],
  ["/studio/payments", "Payments"],
  ["/studio/compliance", "Compliance"],
  ["/studio/settings", "Settings"],
] as const;

export function StudioNav() {
  const path = usePathname();
  return (
    <nav aria-label="Studio" className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 lg:mx-0 lg:grid lg:px-0">
      {items.map(([href, label]) => {
        const active = href === "/studio" ? path === href : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 rounded-full px-4 py-2 text-sm transition lg:rounded-xl ${active ? "bg-accent font-semibold text-on-accent" : "text-muted hover:bg-raised hover:text-text"}`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
