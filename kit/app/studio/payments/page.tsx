import { headers } from "next/headers";
import { requireCreator } from "@/lib/auth";
import { sql } from "@/lib/db";
import { dateTimeFmt } from "@/lib/format";
import { processorReady, processors } from "@/lib/payments";
import { money } from "@/lib/plans";
import { getSettings, type ProcessorId } from "@/lib/settings";
import { ActionForm } from "@/components/action-form";
import { PageTitle, Section } from "@/components/studio-ui";
import { saveProcessor } from "../actions";

export const metadata = { title: "Payments" };

const labels: Record<string, string> = {
  accnum: "Client account number",
  subacc: "Client sub-account",
  flexId: "FlexForm ID",
  salt: "Salt (dynamic pricing)",
  shopId: "Shop ID",
  signatureKey: "Signature key",
};
const secret = new Set(["salt", "signatureKey"]);

const steps: Record<ProcessorId, string[]> = {
  test: ["Fans can join without paying. Use it to try the site, then switch to a real processor before you share the link."],
  ccbill: [
    "Apply at ccbill.com as an adult merchant (they review the site, ID and 2257 records).",
    "In the CCBill admin create a FlexForm and ask support to enable dynamic pricing; copy the salt.",
    "Under Webhooks, add the URL below, choose all subscription events.",
    "Enter the four values here and save. Make one real purchase to check access is granted.",
  ],
  verotel: [
    "Apply at verotel.com as a merchant and add this site as a FlexPay website.",
    "Copy the shop ID and signature key from the control center.",
    "Set the postback URL below in the website's settings.",
    "Enter the values here and save. Make one real purchase to check access is granted.",
  ],
};

export default async function Payments() {
  await requireCreator();
  const s = (await getSettings())!;
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const postbackUrl = (id: ProcessorId) =>
    id === "ccbill" ? `${origin}/api/payments/ccbill?key=${s.processor_config.webhookKey ?? "(save once to create)"}` : `${origin}/api/payments/${id}`;
  const [payments, events, totals] = await Promise.all([
    sql<{ kind: string; amount: string; created_at: Date; email: string | null }[]>`
      select p.kind, p.amount, p.created_at, u.email from payments p left join users u on u.id = p.user_id order by p.created_at desc limit 25`,
    sql<{ provider: string; event: string; outcome: string; created_at: Date }[]>`
      select provider, event, outcome, created_at from payment_events order by id desc limit 25`,
    sql<{ d30: string; all: string }[]>`
      select coalesce(sum(amount) filter (where created_at > now() - interval '30 days'), 0) as d30, coalesce(sum(amount), 0) as all from payments`,
  ]);

  return (
    <>
      <PageTitle
        title="Payments"
        lead="Fans pay through your own merchant account with an adult-friendly processor. Money goes straight to you; this site only records who has access."
      />
      {s.processor === "test" && (
        <p className="mb-6 rounded-2xl border border-accent/40 bg-accent/10 px-5 py-4 text-sm">
          <b>Test mode is on.</b> Anyone can join for free. Switch to CCBill or Verotel once your merchant account is approved.
        </p>
      )}
      {s.processor !== "test" && !processorReady(s) && (
        <p className="mb-6 rounded-2xl border border-danger/40 bg-danger/10 px-5 py-4 text-sm text-danger">Some {processors[s.processor].name} details are missing, so nobody can join yet.</p>
      )}

      <Section title="Processor">
        <ActionForm action={saveProcessor} submit="Save">
          <fieldset className="grid gap-3 sm:grid-cols-3">
            <legend className="sr-only">Processor</legend>
            {(Object.keys(processors) as ProcessorId[]).map((id) => (
              <label key={id} className="flex cursor-pointer items-center gap-3 rounded-2xl border border-line bg-raised px-4 py-3 has-checked:border-accent">
                <input type="radio" name="processor" value={id} defaultChecked={s.processor === id} className="accent-accent" />
                {processors[id].name}
              </label>
            ))}
          </fieldset>
          {(["ccbill", "verotel"] as const).map((id) => (
            <div key={id} data-for={id} className="processor-fields rounded-2xl bg-raised p-4">
              <p className="font-semibold">{processors[id].name} details</p>
              <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-muted">
                {steps[id].map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <p className="mt-4 text-sm">
                <span className="label">{id === "ccbill" ? "Webhook URL" : "Postback URL"}</span>
                <code className="block break-all rounded-xl bg-bg px-3 py-2 text-xs">{postbackUrl(id)}</code>
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {processors[id].fields.map((f) => (
                  <label key={f}>
                    <span className="label">{labels[f] ?? f}</span>
                    <input
                      className="field"
                      name={f}
                      autoComplete="off"
                      defaultValue={secret.has(f) ? "" : (s.processor_config[f] ?? "")}
                      placeholder={secret.has(f) && s.processor_config[f] ? "Saved — leave empty to keep" : ""}
                    />
                  </label>
                ))}
              </div>
            </div>
          ))}
          <label>
            <span className="label">Statement name (what fans see on their bank statement)</span>
            <input className="field" name="descriptor" maxLength={40} defaultValue={s.descriptor} placeholder="e.g. CCBILL.COM*SITENAME" />
          </label>
        </ActionForm>
      </Section>

      <Section title="Money in" lead={`Last 30 days ${money(Number(totals[0].d30))} · all time ${money(Number(totals[0].all))}. Payouts and fees are in your processor's dashboard.`}>
        <ul className="grid gap-1 text-sm">
          {payments.length === 0 && <li className="text-muted">No payments yet.</li>}
          {payments.map((p, i) => (
            <li key={i} className="flex flex-wrap justify-between gap-2 border-b border-line py-2 last:border-0">
              <span className="text-muted">
                {dateTimeFmt.format(p.created_at)} · {p.kind} · {p.email ?? "deleted account"}
              </span>
              <span>{money(Number(p.amount))}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Processor messages" lead="Every message received from the processor, newest first. Useful if a fan says they paid but can't see posts.">
        <ul className="grid gap-1 text-sm">
          {events.length === 0 && <li className="text-muted">Nothing received yet.</li>}
          {events.map((e, i) => (
            <li key={i} className="flex flex-wrap justify-between gap-2 border-b border-line py-2 last:border-0">
              <span className="text-muted">
                {dateTimeFmt.format(e.created_at)} · {e.provider} · {e.event}
              </span>
              <span>{e.outcome}</span>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
