"use server";

import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { checkoutUrl, processorReady } from "@/lib/payments";
import type { CheckoutRow } from "@/lib/payments/types";
import { planIds, quote, tierIds, type Choice, type TierId } from "@/lib/plans";
import { getSettings, pricing } from "@/lib/settings";
import type { FormState } from "@/components/action-form";

export async function startCheckout(_: FormState, data: FormData): Promise<FormState> {
  const s = await getSettings();
  if (!s) return { error: "The site isn't set up yet." };
  const tier = String(data.get("tier")) as TierId;
  const plan = String(data.get("plan")) as Choice;
  const code = String(data.get("code") ?? "").trim().toUpperCase();
  const p = pricing(s);
  const valid = tierIds.includes(tier) && (plan === "trial" ? p.trial.on : planIds.includes(plan) && p.bundles[plan].on);
  if (!valid) return { error: "Choose a plan." };
  if (data.get("consent") !== "on") return { error: "Please confirm the billing terms." };

  const user = await getUser();
  if (!user) redirect(`/signup?next=${encodeURIComponent(`/join?tier=${tier}&plan=${plan}&code=${code}`)}`);
  if (user.role !== "fan") return { error: "Sign in with a fan account to join." };
  if (!processorReady(s)) return { error: "Payments aren't set up yet. Please try again later." };

  // Codes apply to paid plans only, not to the trial.
  const [promo] = code && plan !== "trial" ? await sql<{ pct: number }[]>`select pct from codes where code = ${code} and active` : [];
  const q = quote(p, tier, plan, promo?.pct ?? 0);
  const [checkout] = await sql<CheckoutRow[]>`
    insert into checkouts (user_id, tier, plan, code, amount, period_days, recurring_amount, recurring_days, provider)
    values (${user.id}, ${tier}, ${plan}, ${promo ? code : null}, ${q.amount}, ${q.periodDays}, ${q.recurringAmount}, ${q.recurringDays}, ${s.processor})
    returning id, tier, plan, amount, period_days, recurring_amount, recurring_days`;
  redirect(checkoutUrl(s, checkout, user.email));
}
