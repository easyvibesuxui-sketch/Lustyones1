import { getSettings } from "@/lib/settings";
import { serveStored } from "@/lib/serve";

// The creator's avatar and cover photo, shown to everyone.
export async function GET(_req: Request, ctx: RouteContext<"/site-media/[slot]">) {
  const { slot } = await ctx.params;
  const s = await getSettings();
  const key = slot === "avatar" ? s?.avatar_key : slot === "cover" ? s?.cover_key : null;
  if (!key) return new Response("Not found", { status: 404 });
  return serveStored(key, "public");
}
