import { getUser } from "@/lib/auth";
import { sql } from "@/lib/db";

// All of the site's data in one JSON file. Password hashes and payment processor keys are left out.
export async function GET() {
  if ((await getUser())?.role !== "creator") return new Response("Forbidden", { status: 403 });
  const [[settings], users, posts, media, subscriptions, payments, codes, reports] = await Promise.all([
    sql`select site_name, handle, tagline, bio, avatar_key, cover_key, accent, tiers, bundles, trial, processor, descriptor, support_email, custodian, terms, privacy from settings`,
    sql`select id, email, role, handle, marketing, source, created_at from users order by created_at`,
    sql`select * from posts order by created_at`,
    sql`select * from media order by post_id, position`,
    sql`select * from subscriptions order by created_at`,
    sql`select * from payments order by created_at`,
    sql`select * from codes order by created_at`,
    sql`select * from reports order by created_at`,
  ]);
  const body = JSON.stringify({ exported_at: new Date(), settings, users, posts, media, subscriptions, payments, codes, reports }, null, 2);
  return new Response(body, {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="site-export-${new Date().toISOString().slice(0, 10)}.json"`,
      "cache-control": "no-store",
    },
  });
}
