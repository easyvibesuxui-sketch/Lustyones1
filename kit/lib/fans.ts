import "server-only";
import { sql } from "./db";

export type FanStatus = "active" | "trial" | "cancelling" | "expired" | "lead";
export const fanStatuses: FanStatus[] = ["active", "trial", "cancelling", "expired", "lead"];
export const statusNames: Record<FanStatus, string> = {
  active: "Active",
  trial: "On trial",
  cancelling: "Cancelled, access left",
  expired: "Expired",
  lead: "Signed up, never paid",
};

export type FanRow = {
  id: string;
  email: string;
  handle: string;
  created_at: Date;
  source: string;
  marketing: boolean;
  tier: string | null;
  plan: string | null;
  access_expires_at: Date | null;
  spent: number;
  status: FanStatus;
};

// Every fan with their latest membership and what they have paid in total.
export async function listFans(): Promise<FanRow[]> {
  const rows = await sql<(Omit<FanRow, "status" | "spent"> & { spent: string; sub_status: string | null })[]>`
    select u.id, u.email, u.handle, u.created_at, u.source, u.marketing,
      s.tier, s.plan, s.status as sub_status, s.access_expires_at,
      coalesce((select sum(amount) from payments where user_id = u.id), 0) as spent
    from users u
    left join lateral (
      select tier, plan, status, access_expires_at from subscriptions where user_id = u.id order by access_expires_at desc limit 1
    ) s on true
    where u.role = 'fan'
    order by u.created_at desc`;
  const now = Date.now();
  return rows.map(({ sub_status, ...r }) => {
    let status: FanStatus = "lead";
    if (r.access_expires_at) {
      if (r.access_expires_at.getTime() <= now) status = "expired";
      else if (sub_status !== "active") status = "cancelling";
      else status = r.plan === "trial" ? "trial" : "active";
    }
    return { ...r, spent: Number(r.spent), status };
  });
}

export function fansCsv(fans: FanRow[]) {
  const cell = (v: unknown) => {
    let s = v instanceof Date ? v.toISOString() : String(v ?? "");
    // Stop spreadsheet apps from running a value as a formula.
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const header = ["email", "name", "status", "tier", "plan", "joined", "access_until", "spent_usd", "source", "email_ok"];
  const rows = fans.map((f) =>
    [f.email, f.handle, f.status, f.tier, f.plan, f.created_at, f.access_expires_at, f.spent.toFixed(2), f.source, f.marketing ? "yes" : "no"].map(cell).join(","),
  );
  return [header.join(","), ...rows].join("\r\n");
}
