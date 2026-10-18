import Link from "next/link";
import { requireCreator } from "@/lib/auth";
import { sql } from "@/lib/db";
import { processorReady, processors } from "@/lib/payments";
import { money } from "@/lib/plans";
import { getSettings } from "@/lib/settings";
import { PageTitle, Stat } from "@/components/studio-ui";

export const metadata = { title: "Overview" };

export default async function Overview() {
  await requireCreator();
  const s = (await getSettings())!;
  const [[n]] = await Promise.all([
    sql<{ members: number; renewing: number; fans30: number; revenue30: string; monthly: string; reports: number; posts: number }[]>`
      select
        (select count(distinct user_id)::int from subscriptions where access_expires_at > now()) as members,
        (select count(*)::int from subscriptions where access_expires_at > now() and status = 'active') as renewing,
        (select count(*)::int from users where role = 'fan' and created_at > now() - interval '30 days') as fans30,
        (select coalesce(sum(amount), 0) from payments where created_at > now() - interval '30 days') as revenue30,
        (select coalesce(sum(c.recurring_amount * 30.0 / c.recurring_days), 0)
           from subscriptions sub join checkouts c on c.id = sub.checkout_id
           where sub.access_expires_at > now() and sub.status = 'active') as monthly,
        (select count(*)::int from reports where status = 'open') as reports,
        (select count(*)::int from posts) as posts`,
  ]);

  const checklist: [boolean, string, string][] = [
    [!!s.avatar_key && !!s.cover_key, "Add a profile and cover photo", "/studio/settings"],
    [!!s.bio, "Write the About text", "/studio/settings"],
    [n.posts >= 3, "Publish at least three posts (one public as a teaser)", "/studio/posts"],
    [!!s.custodian, "Add the 2257 custodian of records", "/studio/compliance"],
    [!!s.support_email, "Add a support email", "/studio/compliance"],
    [s.processor !== "test" && processorReady(s), "Connect your payment processor", "/studio/payments"],
  ];

  return (
    <>
      <PageTitle title="Overview" lead={`Welcome back. Payments: ${processors[s.processor].name}.`} />
      {n.reports > 0 && (
        <Link href="/studio/compliance" className="mb-6 block rounded-2xl border border-danger/40 bg-danger/10 px-5 py-4 text-sm text-danger">
          {n.reports} open report{n.reports === 1 ? "" : "s"} to review →
        </Link>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Members with access" value={n.members} note={`${n.renewing} renewing`} />
        <Stat label="Monthly recurring" value={money(Number(n.monthly))} note="from renewing memberships" />
        <Stat label="Revenue, 30 days" value={money(Number(n.revenue30))} note="before processor fees" />
        <Stat label="New sign-ups, 30 days" value={n.fans30} />
      </div>
      {checklist.some(([done]) => !done) && (
        <section className="card mt-8">
          <h2 className="font-display text-3xl font-semibold">Before you launch</h2>
          <ul className="mt-4 grid gap-2">
            {checklist.map(([done, label, href]) => (
              <li key={label} className="flex items-center gap-3">
                <span aria-hidden="true" className={`grid size-6 place-items-center rounded-full text-xs ${done ? "bg-ok text-bg" : "border border-line"}`}>
                  {done ? "✓" : ""}
                </span>
                {done ? (
                  <span className="text-muted line-through">{label}</span>
                ) : (
                  <Link href={href} className="link">
                    {label}
                  </Link>
                )}
                <span className="sr-only">{done ? "(done)" : "(to do)"}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
