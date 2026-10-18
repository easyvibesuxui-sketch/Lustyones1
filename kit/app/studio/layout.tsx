import Link from "next/link";
import { redirect } from "next/navigation";
import { requireCreator } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { StudioNav } from "@/components/studio-nav";
import { signOut } from "../(site)/auth-actions";

export const metadata = { title: { default: "Studio", template: "%s · Studio" } };

// The creator's admin. Every page and action under /studio checks the creator's session itself;
// this layout only adds the frame.
export default async function StudioLayout({ children }: LayoutProps<"/studio">) {
  const s = await getSettings();
  if (!s) redirect("/setup");
  await requireCreator();
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 lg:grid lg:grid-cols-[12rem_1fr] lg:gap-10 lg:py-10">
      <aside className="mb-6 lg:sticky lg:top-10 lg:mb-0 lg:self-start">
        <div className="mb-4 flex items-center justify-between lg:block">
          <p className="font-display text-2xl font-semibold">Studio</p>
          <div className="flex gap-3 text-sm lg:mt-2 lg:grid lg:gap-1">
            <Link href="/" className="link">
              View site
            </Link>
            <form action={signOut}>
              <button className="text-muted hover:text-text">Sign out</button>
            </form>
          </div>
        </div>
        <StudioNav />
      </aside>
      <main className="min-w-0">{children}</main>
    </div>
  );
}
