import Link from "next/link";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { money, months, planIds, planNames, planPrice, quote, tierIds, tierNames, type Choice, type TierId } from "@/lib/plans";
import { getSettings, pricing } from "@/lib/settings";
import { processors } from "@/lib/payments";
import { ActionForm } from "@/components/action-form";
import { AutoSubmitForm } from "@/components/auto-submit";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { startCheckout } from "./actions";

export const metadata = { title: "Join" };

const perks: Record<TierId, string[]> = {
  fan: ["Every photo set in the feed", "New posts every week"],
  vip: ["Everything in Fan", "VIP-only sets", "First look at new shoots"],
};

const every = (days: number) => (days % 30 === 0 ? (days === 30 ? "month" : `${days / 30} months`) : `${days} days`);

export default async function Join({ searchParams }: PageProps<"/join">) {
  const s = await getSettings();
  if (!s) redirect("/setup");
  const p = pricing(s);
  const q = await searchParams;
  const tiers = tierIds.filter((t) => p.tiers[t] > 0);
  const choices: Choice[] = [...(p.trial.on ? (["trial"] as const) : []), ...planIds.filter((id) => p.bundles[id].on)];
  const tier = tiers.includes(q.tier as TierId) ? (q.tier as TierId) : tiers[0];
  const plan = choices.includes(q.plan as Choice) ? (q.plan as Choice) : (choices.find((c) => c === "three") ?? choices[0]);
  const codeInput = String(q.code ?? "").trim().toUpperCase().slice(0, 32);
  const [promo] = codeInput && plan !== "trial" ? await sql<{ pct: number }[]>`select pct from codes where code = ${codeInput} and active` : [];
  const total = quote(p, tier, plan, promo?.pct ?? 0);

  return (
    <>
      <SiteHeader s={s} />
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="font-display text-5xl font-semibold">Join {s.site_name}</h1>
        {s.processor === "test" && (
          <p className="mt-4 rounded-2xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm">Test mode: no real payment is taken.</p>
        )}

        <AutoSubmitForm className="mt-8 grid gap-8">
          <fieldset>
            <legend className="label">Tier</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {tiers.map((t) => (
                <label key={t} className="card flex cursor-pointer gap-3 p-5 has-checked:border-accent">
                  <input type="radio" name="tier" value={t} defaultChecked={t === tier} className="mt-1.5 accent-accent" />
                  <span>
                    <span className="font-display text-2xl font-semibold">{tierNames[t]}</span>
                    <span className="block text-sm text-muted">{money(p.tiers[t])} / month</span>
                    <ul className="mt-2 grid gap-1 text-sm text-muted">
                      {perks[t].map((perk) => (
                        <li key={perk}>· {perk}</li>
                      ))}
                    </ul>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="label">Plan</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {choices.map((c) => (
                <label key={c} className="card flex cursor-pointer items-center justify-between gap-3 p-5 has-checked:border-accent">
                  <span className="flex items-center gap-3">
                    <input type="radio" name="plan" value={c} defaultChecked={c === plan} className="accent-accent" />
                    <span className="font-semibold">{c === "trial" ? `${p.trial.days}-day trial` : planNames[c]}</span>
                  </span>
                  <span className="text-right text-sm">
                    {c === "trial" ? (
                      money(p.trial.price)
                    ) : (
                      <>
                        {money(planPrice(p, tier, c))}
                        {p.bundles[c].pct > 0 && <span className="block text-ok">Save {p.bundles[c].pct}%</span>}
                        {months[c] > 1 && <span className="block text-muted">{money(planPrice(p, tier, c) / months[c])}/mo</span>}
                      </>
                    )}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-wrap items-end gap-3">
            <label className="grow">
              <span className="label">Promo code</span>
              <input className="field uppercase" name="code" defaultValue={codeInput} maxLength={32} autoComplete="off" />
            </label>
            <button className="btn-ghost">Update total</button>
          </div>
          {codeInput && plan !== "trial" && (
            <p className={`-mt-5 text-sm ${promo ? "text-ok" : "text-danger"}`}>{promo ? `${codeInput}: ${promo.pct}% off the first payment.` : "That code isn't valid."}</p>
          )}
        </AutoSubmitForm>

        <section className="card mt-8">
          <p className="flex items-baseline justify-between gap-4">
            <span className="text-muted">Due today</span>
            <span className="font-display text-4xl font-semibold">{money(total.amount)}</span>
          </p>
          <p className="mt-2 text-sm text-muted">
            Then {money(total.recurringAmount)} every {every(total.recurringDays)}, starting {every(total.periodDays)} from today, until you cancel.
          </p>
          <div className="mt-6">
            <ActionForm action={startCheckout} submit="Continue to secure payment">
              <input type="hidden" name="tier" value={tier} />
              <input type="hidden" name="plan" value={plan} />
              <input type="hidden" name="code" value={promo ? codeInput : ""} />
              <label className="flex gap-3 text-sm">
                <input type="checkbox" name="consent" required className="mt-1 accent-accent" />
                <span>
                  I understand my membership renews automatically at {money(total.recurringAmount)} every {every(total.recurringDays)} until I cancel, and I can cancel any time.
                </span>
              </label>
            </ActionForm>
          </div>
          <p className="mt-4 text-xs text-muted">
            Payment is processed by {processors[s.processor].name}.{s.descriptor && <> Your statement will show “{s.descriptor}”.</>} See the{" "}
            <Link href="/legal#terms" className="link">
              terms
            </Link>
            .
          </p>
        </section>
      </main>
      <SiteFooter s={s} />
    </>
  );
}
