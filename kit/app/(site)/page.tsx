import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getAccess, getUser } from "@/lib/auth";
import { getCounts, getFeed } from "@/lib/content";
import { money, months, planIds, planNames, planPrice, tierIds, tierNames } from "@/lib/plans";
import { getSettings, pricing } from "@/lib/settings";
import { AgeGate } from "@/components/age-gate";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { PostCard } from "@/components/post-card";
import { sql } from "@/lib/db";

import { dateFmt } from "@/lib/format";

export default async function Home() {
  const s = await getSettings();
  if (!s) redirect("/setup");
  const user = await getUser();
  const [ageOk, access, feed, counts] = await Promise.all([
    cookies().then((c) => c.get("age_ok")?.value === "1"),
    getAccess(),
    getFeed(user?.role === "creator"),
    getCounts(),
  ]);
  const p = pricing(s);
  const cheapest = Math.min(...tierIds.flatMap((t) => planIds.filter((id) => p.bundles[id].on).map((id) => planPrice(p, t, id) / months[id])));
  const until = user && access && user.role === "fan" ? await memberUntil(user.id) : null;

  return (
    <>
      {!ageOk && <AgeGate name={s.site_name} />}
      <SiteHeader s={s} />
      <main className="mx-auto max-w-5xl px-4" inert={!ageOk}>
        <section className="relative -mx-4 sm:mx-0">
          <div className="aspect-[12/5] overflow-hidden bg-raised sm:mt-6 sm:rounded-3xl">
            {s.cover_key && <img src={`/site-media/cover?v=${s.updated_at.getTime()}`} alt="" className="size-full object-cover" />}
          </div>
          <div className="px-4 sm:px-8">
            <div className="-mt-12 size-28 overflow-hidden rounded-full border-4 border-bg bg-raised sm:-mt-16 sm:size-36">
              {s.avatar_key && <img src={`/site-media/avatar?v=${s.updated_at.getTime()}`} alt={s.site_name} className="size-full object-cover" />}
            </div>
          </div>
        </section>

        <section className="mt-4 grid gap-8 sm:px-8 lg:grid-cols-[1fr_22rem]">
          <div>
            <h1 className="font-display text-5xl font-semibold leading-none">{s.site_name}</h1>
            {s.handle && <p className="mt-2 text-muted">@{s.handle}</p>}
            {s.tagline && <p className="mt-4 text-lg">{s.tagline}</p>}
            {s.bio && <p className="mt-3 whitespace-pre-line text-muted">{s.bio}</p>}
            <p className="mt-5 flex gap-5 text-sm text-muted">
              <span>
                <b className="text-text">{counts.posts}</b> posts
              </span>
              <span>
                <b className="text-text">{counts.photos}</b> photos
              </span>
            </p>
          </div>

          <aside className="card self-start">
            {access ? (
              <>
                <p className="text-sm uppercase tracking-[0.2em] text-muted">Your membership</p>
                <p className="mt-2 font-display text-3xl font-semibold">{tierNames[access]}</p>
                {until && <p className="mt-2 text-sm text-muted">Access until {dateFmt.format(until)}</p>}
                {access === "fan" && p.tiers.vip > 0 && (
                  <Link href="/join?tier=vip" className="btn-ghost mt-5 w-full">
                    Upgrade to VIP
                  </Link>
                )}
              </>
            ) : (
              <>
                <p className="text-sm uppercase tracking-[0.2em] text-muted">Membership</p>
                <p className="mt-2 font-display text-3xl font-semibold">From {money(cheapest)}/mo</p>
                <ul className="mt-4 grid gap-2 text-sm text-muted">
                  {tierIds.map((t) => (
                    <li key={t} className="flex justify-between gap-4">
                      <span>{tierNames[t]}</span>
                      <span>
                        {money(p.tiers[t])} / {planNames.month}
                      </span>
                    </li>
                  ))}
                </ul>
                {p.trial.on && (
                  <p className="mt-4 rounded-2xl bg-raised px-4 py-3 text-sm">
                    Try {p.trial.days} days for {money(p.trial.price)}
                  </p>
                )}
                <Link href="/join" className="btn mt-5 w-full">
                  Join now
                </Link>
              </>
            )}
          </aside>
        </section>

        <section className="mt-12 grid gap-8 sm:px-8" aria-label="Posts">
          {feed.length === 0 && <p className="card text-center text-muted">No posts yet.</p>}
          {feed.map((post) => (
            <PostCard key={post.id} post={post} tier={access} />
          ))}
        </section>
      </main>
      <SiteFooter s={s} />
    </>
  );
}

async function memberUntil(userId: string) {
  const [row] = await sql<{ until: Date }[]>`select max(access_expires_at) as until from subscriptions where user_id = ${userId}`;
  return row?.until ?? null;
}
