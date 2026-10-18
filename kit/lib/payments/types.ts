// What a payment processor told us, in one shape for every processor.
export type PaymentEvent =
  | { kind: "sale"; checkoutId: string; ref: string; txn: string; amount: number; nextAt?: Date }
  | { kind: "rebill"; ref: string; txn: string; amount: number; nextAt?: Date }
  | { kind: "cancel"; ref: string }
  | { kind: "expire"; ref: string }
  | { kind: "refund"; ref: string; txn: string; amount: number; chargeback?: boolean }
  | { kind: "ignore"; reason: string };

export type CheckoutRow = {
  id: string;
  tier: string;
  plan: string;
  amount: number;
  period_days: number;
  recurring_amount: number;
  recurring_days: number;
};

export type Postback = { event: string; payload: Record<string, string>; events: PaymentEvent[]; reply: string };

export class Unauthorized extends Error {}

// A YYYY-MM-DD (or full) date from a processor, or undefined.
export function parseDate(v: string | undefined) {
  if (!v) return undefined;
  const d = new Date(v.length === 10 ? `${v}T23:59:59Z` : v);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export const num = (v: string | undefined) => (v && !Number.isNaN(Number(v)) ? Number(v) : 0);

// Form, query and JSON bodies all become a flat map of strings.
export async function readParams(req: Request) {
  const out: Record<string, string> = {};
  new URL(req.url).searchParams.forEach((v, k) => (out[k] = v));
  if (req.method === "POST") {
    const type = req.headers.get("content-type") ?? "";
    const text = await req.text();
    if (type.includes("json")) {
      try {
        for (const [k, v] of Object.entries(JSON.parse(text) as Record<string, unknown>)) out[k] = typeof v === "string" ? v : JSON.stringify(v);
      } catch {
        // Not JSON after all: fall through to form parsing.
      }
    } else {
      new URLSearchParams(text).forEach((v, k) => (out[k] = v));
    }
  }
  return out;
}
