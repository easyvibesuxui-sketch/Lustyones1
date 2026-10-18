import { requireCreator } from "@/lib/auth";
import { sql } from "@/lib/db";
import { money, planIds, planNames, planPrice, tierNames } from "@/lib/plans";
import { getSettings, pricing } from "@/lib/settings";
import { ActionForm } from "@/components/action-form";
import { PageTitle, Section } from "@/components/studio-ui";
import { addCode, savePricing, toggleCode } from "../actions";

export const metadata = { title: "Memberships" };

export default async function Memberships() {
  await requireCreator();
  const s = (await getSettings())!;
  const p = pricing(s);
  const codes = await sql<{ code: string; pct: number; uses: number; active: boolean }[]>`select code, pct, uses, active from codes order by created_at desc`;
  return (
    <>
      <PageTitle title="Memberships" lead="Two tiers, longer plans at a discount, an optional trial and promo codes. Changes apply to new members." />
      <Section title="Prices">
        <ActionForm action={savePricing} submit="Save prices">
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className="label">{tierNames.fan} — monthly price (USD)</span>
              <input className="field" name="tier_fan" type="number" step="0.01" min="3" defaultValue={p.tiers.fan} required />
            </label>
            <label>
              <span className="label">{tierNames.vip} — monthly price (0 switches VIP off)</span>
              <input className="field" name="tier_vip" type="number" step="0.01" min="0" defaultValue={p.tiers.vip} required />
            </label>
          </div>
          <fieldset className="grid gap-3">
            <legend className="label">Plans</legend>
            {planIds.map((id) => (
              <div key={id} className="flex flex-wrap items-center gap-4 rounded-2xl bg-raised px-4 py-3">
                <label className="flex w-36 items-center gap-3">
                  <input type="checkbox" name={`on_${id}`} defaultChecked={p.bundles[id].on} disabled={id === "month"} className="accent-accent" />
                  {planNames[id]}
                </label>
                {id !== "month" && (
                  <label className="flex items-center gap-2 text-sm text-muted">
                    Discount
                    <input className="field w-20 py-2" name={`pct_${id}`} type="number" min="0" max="80" defaultValue={p.bundles[id].pct} />%
                  </label>
                )}
                <span className="ml-auto text-sm text-muted">
                  Fan {money(planPrice(p, "fan", id))}
                  {p.tiers.vip > 0 && ` · VIP ${money(planPrice(p, "vip", id))}`}
                </span>
              </div>
            ))}
          </fieldset>
          <fieldset className="grid gap-3 rounded-2xl bg-raised p-4">
            <legend className="sr-only">Trial</legend>
            <label className="flex items-center gap-3">
              <input type="checkbox" name="trial_on" defaultChecked={p.trial.on} className="accent-accent" />
              Offer a trial (then monthly at the tier price)
            </label>
            <div className="flex flex-wrap gap-4">
              <label className="text-sm text-muted">
                Days
                <input className="field mt-1 w-24 py-2" name="trial_days" type="number" min="1" max="30" defaultValue={p.trial.days} />
              </label>
              <label className="text-sm text-muted">
                Price (USD)
                <input className="field mt-1 w-28 py-2" name="trial_price" type="number" step="0.01" min="0.95" defaultValue={p.trial.price} />
              </label>
            </div>
            <p className="text-xs text-muted">Fans must tick a box agreeing to the renewal price before a trial starts.</p>
          </fieldset>
        </ActionForm>
      </Section>

      <Section title="Promo codes" lead="A code takes a percentage off a fan's first payment on any plan except the trial. Share links like yoursite.com/join?code=SUMMER.">
        <ActionForm action={addCode} submit="Add code" resetOnSuccess className="flex flex-wrap items-end gap-3">
          <label className="grow">
            <span className="label">Code</span>
            <input className="field uppercase" name="code" maxLength={32} placeholder="SUMMER30" required />
          </label>
          <label>
            <span className="label">% off</span>
            <input className="field w-24" name="pct" type="number" min="1" max="90" defaultValue="20" required />
          </label>
        </ActionForm>
        <ul className="mt-5 grid gap-2">
          {codes.length === 0 && <li className="text-sm text-muted">No codes yet.</li>}
          {codes.map((c) => (
            <li key={c.code} className="flex flex-wrap items-center gap-4 rounded-2xl bg-raised px-4 py-3 text-sm">
              <b className={c.active ? "" : "text-muted line-through"}>{c.code}</b>
              <span className="text-muted">
                {c.pct}% off · used {c.uses}×
              </span>
              <ActionForm action={toggleCode} submit={c.active ? "Switch off" : "Switch on"} variant="btn-ghost" className="ml-auto">
                <input type="hidden" name="code" value={c.code} />
              </ActionForm>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
