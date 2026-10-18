import { getAccess, getUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { canSee, type Visibility } from "@/lib/plans";
import { serveStored } from "@/lib/serve";

// A post photo. The blurred preview is open to everyone; the photo itself only to members whose
// tier covers the post (or to anyone, for a public post).
export async function GET(req: Request, ctx: RouteContext<"/media/[id]">) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response("Not found", { status: 404 });
  const [m] = await sql<{ key: string; preview_key: string; visibility: Visibility; hidden: boolean }[]>`
    select m.key, m.preview_key, p.visibility, p.hidden from media m join posts p on p.id = m.post_id where m.id = ${id}`;
  if (!m || (m.hidden && (await getUser())?.role !== "creator")) return new Response("Not found", { status: 404 });
  if (new URL(req.url).searchParams.get("v") === "preview") return serveStored(m.preview_key, "public");
  if (!canSee(await getAccess(), m.visibility)) return new Response("Members only", { status: 403 });
  return serveStored(m.key, m.visibility === "public" ? "public" : "private");
}
