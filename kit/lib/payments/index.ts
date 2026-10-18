import "server-only";
import { sql } from "../db";
import type { ProcessorId, Settings } from "../settings";
import { ccbillCheckoutUrl, ccbillFields, ccbillPostback } from "./ccbill";
import { verotelCheckoutUrl, verotelFields, verotelPostback } from "./verotel";
import { Unauthorized, type CheckoutRow, type PaymentEvent, type Postback } from "./types";

export { Unauthorized };
export type { PaymentEvent };

export const processors: Record<ProcessorId, { name: string; fields: readonly string[] }> = {
  test: { name: "Test mode", fields: [] },
  ccbill: { name: "CCBill", fields: ccbillFields },
  verotel: { name: "Verotel", fields: verotelFields },
};

// Whether the creator has entered everything the chosen processor needs.
export function processorReady(s: Settings) {
  return processors[s.processor].fields.every((f) => s.processor_config[f]?.trim());
}

// Where to send a fan to pay for a checkout.
export function checkoutUrl(s: Settings, c: CheckoutRow, email: string) {
  switch (s.processor) {
    case "ccbill":
      return ccbillCheckoutUrl(c, s.processor_config, email);
    case "verotel":
      return verotelCheckoutUrl(c, s.processor_config, `${s.site_name} membership`, email);
    case "test":
      return `/checkout/test/${c.id}`;
  }
}

// Messages are accepted from any processor whose keys are saved, not only the current one, so
// members who joined before a switch keep renewing.
export async function readPostback(provider: string, req: Request, s: Settings): Promise<Postback | null> {
  if (provider === "ccbill") return ccbillPostback(req, s.processor_config);
  if (provider === "verotel") return verotelPostback(req, s.processor_config);
  return null;
}

const dayMs = 864e5;

// Applies one processor event to the database. Safe to receive twice: payments are unique per
// processor transaction ID, so a repeated message changes nothing. Returns a short outcome note.
export async function applyEvent(provider: string, ev: PaymentEvent): Promise<string> {
  if (ev.kind === "ignore") return `ignored (${ev.reason})`;
  return sql.begin(async (tx) => {
    if (ev.kind === "sale") {
      const [c] = await tx<(CheckoutRow & { user_id: string; code: string | null })[]>`
        select * from checkouts where id = ${ev.checkoutId} and provider = ${provider} and status = 'open' for update`;
      if (!c) {
        const [existing] = await tx`select 1 from subscriptions where provider = ${provider} and provider_ref = ${ev.ref}`;
        return existing ? "duplicate" : "unknown checkout";
      }
      // Access runs to the processor's next billing date when it gives one, plus a day's grace.
      const until = new Date((ev.nextAt?.getTime() ?? Date.now() + c.period_days * dayMs) + dayMs);
      const [sub] = await tx<{ id: string }[]>`
        insert into subscriptions (user_id, tier, plan, provider, provider_ref, checkout_id, renew_days, access_expires_at)
        values (${c.user_id}, ${c.tier}, ${c.plan}, ${provider}, ${ev.ref}, ${c.id}, ${c.recurring_days}, ${until})
        returning id`;
      await tx`
        insert into payments (provider, provider_txn, user_id, subscription_id, kind, amount)
        values (${provider}, ${ev.txn}, ${c.user_id}, ${sub.id}, 'sale', ${ev.amount || c.amount})
        on conflict do nothing`;
      await tx`update checkouts set status = 'paid' where id = ${c.id}`;
      if (c.code) await tx`update codes set uses = uses + 1 where code = ${c.code}`;
      return "access granted";
    }

    const [sub] = await tx<{ id: string; user_id: string; renew_days: number }[]>`
      select id, user_id, renew_days from subscriptions where provider = ${provider} and provider_ref = ${ev.ref} for update`;
    if (!sub) return "unknown subscription";

    if (ev.kind === "rebill") {
      const added = await tx`
        insert into payments (provider, provider_txn, user_id, subscription_id, kind, amount)
        values (${provider}, ${ev.txn}, ${sub.user_id}, ${sub.id}, 'rebill', ${ev.amount})
        on conflict do nothing returning id`;
      if (!added.length) return "duplicate";
      const until = ev.nextAt ? new Date(ev.nextAt.getTime() + dayMs) : null;
      await tx`
        update subscriptions set status = 'active', cancelled_at = null,
          access_expires_at = coalesce(${until}::timestamptz, greatest(access_expires_at, now()) + make_interval(days => renew_days))
        where id = ${sub.id}`;
      return "renewed";
    }
    if (ev.kind === "cancel") {
      // The fan keeps what they paid for; access ends at access_expires_at.
      await tx`update subscriptions set status = 'cancelled', cancelled_at = now() where id = ${sub.id} and status = 'active'`;
      return "cancelled";
    }
    if (ev.kind === "expire") {
      await tx`update subscriptions set status = 'ended', access_expires_at = least(access_expires_at, now()) where id = ${sub.id}`;
      return "ended";
    }
    // Refund or chargeback: record it and end access now.
    await tx`
      insert into payments (provider, provider_txn, user_id, subscription_id, kind, amount)
      values (${provider}, ${ev.txn}, ${sub.user_id}, ${sub.id}, ${ev.chargeback ? "chargeback" : "refund"}, ${-Math.abs(ev.amount)})
      on conflict do nothing`;
    await tx`update subscriptions set status = 'ended', access_expires_at = least(access_expires_at, now()) where id = ${sub.id}`;
    return ev.chargeback ? "chargeback, access ended" : "refunded, access ended";
  });
}

export async function logEvent(provider: string, event: string, outcome: string, payload: Record<string, string>) {
  await sql`insert into payment_events (provider, event, outcome, payload) values (${provider}, ${event}, ${outcome}, ${sql.json(payload)})`;
}
