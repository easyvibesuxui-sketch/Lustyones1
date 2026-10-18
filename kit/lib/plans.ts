// Membership tiers and billing lengths, and how a price is worked out. Shared by the site,
// the studio and the payment adapters, so every place charges the same amount.

export type TierId = "fan" | "vip";
export type PlanId = "month" | "three" | "six" | "twelve";
export type Choice = PlanId | "trial";
export type Visibility = "public" | TierId;

export type Bundles = Record<PlanId, { on: boolean; pct: number }>;
export type Trial = { on: boolean; days: number; price: number };
export type Pricing = { tiers: Record<TierId, number>; bundles: Bundles; trial: Trial };

export const tierIds: TierId[] = ["fan", "vip"];
export const planIds: PlanId[] = ["month", "three", "six", "twelve"];
export const months: Record<PlanId, number> = { month: 1, three: 3, six: 6, twelve: 12 };

export const tierNames: Record<TierId, string> = { fan: "Fan", vip: "VIP" };
export const planNames: Record<PlanId, string> = { month: "1 month", three: "3 months", six: "6 months", twelve: "12 months" };

// Which tiers can open a post. "public" posts are open to everyone.
const rank: Record<Visibility, number> = { public: 0, fan: 1, vip: 2 };
export const canSee = (tier: TierId | null, visibility: Visibility) => rank[visibility] <= (tier ? rank[tier] : 0);

const cents = (n: number) => Math.round(n * 100) / 100;

// The price of one billing period of a plan, before any promo code.
export function planPrice(p: Pricing, tier: TierId, plan: PlanId) {
  return cents(p.tiers[tier] * months[plan] * (1 - p.bundles[plan].pct / 100));
}

// What a fan is charged now and on each renewal. A promo code only lowers the first charge;
// a trial bills the trial price once, then the monthly price.
export function quote(p: Pricing, tier: TierId, choice: Choice, codePct = 0) {
  if (choice === "trial") {
    return { amount: cents(p.trial.price), periodDays: p.trial.days, recurringAmount: p.tiers[tier], recurringDays: 30 };
  }
  const full = planPrice(p, tier, choice);
  const days = months[choice] * 30;
  return { amount: cents(full * (1 - codePct / 100)), periodDays: days, recurringAmount: full, recurringDays: days };
}

export const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
