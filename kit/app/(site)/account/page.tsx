import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { dateFmt } from "@/lib/format";
import { money, planNames, tierNames, type PlanId, type TierId } from "@/lib/plans";
import { getSettings } from "@/lib/settings";
import { processors } from "@/lib/payments";
import { ActionForm } from "@/components/action-form";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { changePassword, deleteAccount, signOut } from "../auth-actions";

export const metadata = { title: "Account" };

type Sub = { id: string; tier: TierId; plan: PlanId | "trial"; status: string; provider: string; access_expires_at: Date };

export default async function Account() {
  const s = await getSettings();
  if (!s) redirect("/setup");
  const user = await requireUser("/account");
  const subs = await sql<Sub[]>`select id, tier, plan, status, provider, access_expires_at from subscriptions where user_id = ${user.id} order by created_at desc`;
  const payments = await sql<{ kind: string; amount: string; created_at: Date }[]>`select kind, amount, created_at from payments where user_id = ${user.id} order by created_at desc limit 20`;
  const now = new Date();
  return (
    <>
      <SiteHeader s={s} />
      <main className="mx-auto grid max-w-3xl gap-6 px-4 py-10">
        <h1 className="font-display text-5xl font-semibold">Account</h1>
        <p className="text-muted">
          Signed in as {user.email}
          {user.role === "creator" && (
            <>
              {" · "}
              <Link href="/studio" className="link">
                Open the studio
              </Link>
            </>
          )}
        </p>

        {user.role === "fan" && (
          <section className="card">
            <h2 className="font-display text-3xl font-semibold">Membership</h2>
            {subs.length === 0 ? (
              <p className="mt-3 text-muted">
                You aren&apos;t a member yet.{" "}
                <Link href="/join" className="link">
                  See the plans
                </Link>
              </p>
            ) : (
              <ul className="mt-4 grid gap-3">
                {subs.map((sub) => {
                  const live = sub.access_expires_at > now;
                  return (
                    <li key={sub.id} className="rounded-2xl bg-raised p-4">
                      <p className="font-semibold">
                        {tierNames[sub.tier]} · {sub.plan === "trial" ? "Trial" : planNames[sub.plan]}
                      </p>
                      <p className="mt-1 text-sm text-muted">
                        {live
                          ? sub.status === "active"
                            ? `Renews automatically. Access until ${dateFmt.format(sub.access_expires_at)}.`
                            : `Cancelled. Access until ${dateFmt.format(sub.access_expires_at)}.`
                          : `Ended ${dateFmt.format(sub.access_expires_at)}.`}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="mt-4 text-sm text-muted">
              Payments are handled by {processors[s.processor].name}
              {s.descriptor && <> and appear on your statement as “{s.descriptor}”</>}. To cancel, use the link in the receipt email from{" "}
              {processors[s.processor].name}
              {s.support_email && (
                <>
                  {" "}
                  or write to{" "}
                  <a className="link" href={`mailto:${s.support_email}`}>
                    {s.support_email}
                  </a>
                </>
              )}
              .
            </p>
            {payments.length > 0 && (
              <ul className="mt-4 grid gap-1 text-sm text-muted">
                {payments.map((p, i) => (
                  <li key={i} className="flex justify-between">
                    <span>
                      {dateFmt.format(p.created_at)} · {p.kind}
                    </span>
                    <span>{money(Number(p.amount))}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <section className="card">
          <h2 className="font-display text-3xl font-semibold">Password</h2>
          <div className="mt-4">
            <ActionForm action={changePassword} submit="Change password" variant="btn-ghost" resetOnSuccess>
              <label>
                <span className="label">Current password</span>
                <input className="field" type="password" name="current" autoComplete="current-password" required />
              </label>
              <label>
                <span className="label">New password (10+ characters)</span>
                <input className="field" type="password" name="password" minLength={10} autoComplete="new-password" required />
              </label>
            </ActionForm>
          </div>
        </section>

        <form action={signOut}>
          <button className="btn-ghost">Sign out</button>
        </form>

        {user.role === "fan" && (
          <section className="card border-danger/30">
            <h2 className="font-display text-3xl font-semibold">Delete account</h2>
            <p className="mt-2 text-sm text-muted">
              Removes your account and email from this site. Cancel any running membership with {processors[s.processor].name} first, or it may keep renewing.
            </p>
            <div className="mt-4">
              <ActionForm action={deleteAccount} submit="Delete my account" variant="btn-danger" confirm="Delete your account for good?">
                <label>
                  <span className="label">Password</span>
                  <input className="field" type="password" name="password" autoComplete="current-password" required />
                </label>
              </ActionForm>
            </div>
          </section>
        )}
      </main>
      <SiteFooter s={s} />
    </>
  );
}
