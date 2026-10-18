import { createHash, timingSafeEqual } from "node:crypto";
import { num, parseDate, readParams, Unauthorized, type CheckoutRow, type PaymentEvent, type Postback } from "./types";

// Verotel FlexPay: the fan pays on Verotel's page; Verotel calls our postback URL for each event
// and expects the reply "OK". Both directions are signed with the shop's signature key.
// Settings from the Verotel control center: shopId, signatureKey.

export const verotelFields = ["shopId", "signatureKey"] as const;

// SHA-256 of "key:name1=value1:name2=value2…" with names in alphabetical order.
function sign(params: Record<string, string>, key: string) {
  const body = Object.keys(params)
    .filter((k) => k !== "signature")
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join(":");
  return createHash("sha256").update(`${key}:${body}`).digest("hex");
}

export function verotelCheckoutUrl(c: CheckoutRow, config: Record<string, string>, description: string, email: string) {
  const params: Record<string, string> = {
    version: "4",
    shopID: config.shopId,
    priceAmount: Number(c.recurring_amount).toFixed(2),
    priceCurrency: "USD",
    description,
    referenceID: c.id,
    type: "subscription",
    subscriptionType: "recurring",
    period: `P${c.recurring_days}D`,
    email,
  };
  // A trial or a promo code makes the first period different from the renewals.
  if (Number(c.amount) !== Number(c.recurring_amount) || c.period_days !== c.recurring_days) {
    params.trialAmount = Number(c.amount).toFixed(2);
    params.trialPeriod = `P${c.period_days}D`;
  }
  params.signature = sign(params, config.signatureKey);
  return `https://secure.verotel.com/startorder?${new URLSearchParams(params)}`;
}

export async function verotelPostback(req: Request, config: Record<string, string>): Promise<Postback> {
  const p = await readParams(req);
  const expected = sign(p, config.signatureKey ?? "");
  const given = (p.signature ?? "").toLowerCase();
  if (!config.signatureKey || given.length !== expected.length || !timingSafeEqual(Buffer.from(given), Buffer.from(expected))) {
    throw new Unauthorized();
  }
  const event = p.event ?? "initial";
  const ref = p.saleID ?? "";
  const txn = p.transactionID ?? "";
  const nextAt = parseDate(p.nextChargeOn ?? p.expiresOn);
  let ev: PaymentEvent;
  switch (event) {
    case "initial":
      ev = { kind: "sale", checkoutId: p.referenceID ?? "", ref, txn, amount: num(p.priceAmount), nextAt };
      break;
    case "rebill":
    case "extend":
      ev = { kind: "rebill", ref, txn, amount: num(p.priceAmount), nextAt };
      break;
    case "cancel":
      ev = { kind: "cancel", ref };
      break;
    case "expiry":
      ev = { kind: "expire", ref };
      break;
    case "credit":
    case "chargeback":
      ev = { kind: "refund", ref, txn: `${event}:${txn}`, amount: num(p.priceAmount), chargeback: event === "chargeback" };
      break;
    default:
      ev = { kind: "ignore", reason: event };
  }
  return { event, payload: p, events: [ev], reply: "OK" };
}
