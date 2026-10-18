import { createHash, timingSafeEqual } from "node:crypto";
import { num, parseDate, readParams, Unauthorized, type CheckoutRow, type PaymentEvent, type Postback } from "./types";

// CCBill: the fan pays on a CCBill FlexForm, and CCBill reports each event to our webhook URL.
// Settings the creator copies from the CCBill admin:
//   accnum   client account number (6 digits)
//   subacc   client sub-account (4 digits)
//   flexId   the FlexForm's ID
//   salt     the sub-account's "salt" for dynamic pricing (ask CCBill support to enable it)
// and one value we generate: webhookKey, part of the webhook URL entered at CCBill.

export const ccbillFields = ["accnum", "subacc", "flexId", "salt"] as const;

const fmt = (n: number) => Number(n).toFixed(2);

export function ccbillCheckoutUrl(c: CheckoutRow, config: Record<string, string>, email: string) {
  const initialPrice = fmt(c.amount);
  const initialPeriod = String(c.period_days);
  const recurringPrice = fmt(c.recurring_amount);
  const recurringPeriod = String(c.recurring_days);
  const numRebills = "99";
  const currencyCode = "840"; // US dollars
  // FlexForms dynamic pricing: an MD5 of the prices, periods, rebills, currency and the salt.
  const formDigest = createHash("md5")
    .update(initialPrice + initialPeriod + recurringPrice + recurringPeriod + numRebills + currencyCode + config.salt)
    .digest("hex");
  const q = new URLSearchParams({
    clientAccnum: config.accnum,
    clientSubacc: config.subacc,
    initialPrice,
    initialPeriod,
    recurringPrice,
    recurringPeriod,
    numRebills,
    currencyCode,
    formDigest,
    email,
    checkout_id: c.id,
  });
  return `https://api.ccbill.com/wap-frontflex/flexforms/${encodeURIComponent(config.flexId)}?${q}`;
}

function sameKey(given: string | null, expected: string | undefined) {
  if (!given || !expected) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function ccbillPostback(req: Request, config: Record<string, string>): Promise<Postback> {
  if (!sameKey(new URL(req.url).searchParams.get("key"), config.webhookKey)) throw new Unauthorized();
  const p = await readParams(req);
  const event = p.eventType ?? "unknown";
  const ref = p.subscriptionId ?? "";
  const txn = p.transactionId ?? "";
  // Extra form fields come back as sent, or with an "X-" prefix, depending on the account's setup.
  const checkoutId = p.checkout_id ?? p["X-checkout_id"] ?? p.X_checkout_id ?? "";
  let ev: PaymentEvent;
  switch (event) {
    case "NewSaleSuccess":
      ev = checkoutId
        ? { kind: "sale", checkoutId, ref, txn, amount: num(p.billedInitialPrice ?? p.accountingInitialPrice ?? p.initialPrice), nextAt: parseDate(p.nextRenewalDate) }
        : { kind: "ignore", reason: "sale without checkout_id" };
      break;
    case "RenewalSuccess":
      ev = { kind: "rebill", ref, txn, amount: num(p.billedAmount ?? p.accountingAmount ?? p.amount), nextAt: parseDate(p.nextRenewalDate) };
      break;
    case "Cancellation":
      ev = { kind: "cancel", ref };
      break;
    case "Expiration":
      ev = { kind: "expire", ref };
      break;
    case "Refund":
    case "Void":
    case "Chargeback":
      ev = { kind: "refund", ref, txn: `${event}:${txn}`, amount: num(p.billedAmount ?? p.accountingAmount ?? p.amount), chargeback: event === "Chargeback" };
      break;
    default:
      ev = { kind: "ignore", reason: event };
  }
  return { event, payload: p, events: [ev], reply: "OK" };
}
