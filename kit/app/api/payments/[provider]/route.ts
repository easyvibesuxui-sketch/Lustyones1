import { applyEvent, logEvent, readPostback, Unauthorized } from "@/lib/payments";
import { getSettings } from "@/lib/settings";

// The address payment processors call when a fan pays, renews, cancels or is refunded.
// The exact URL for each processor is shown in Studio → Payments.
async function handle(req: Request, ctx: RouteContext<"/api/payments/[provider]">) {
  const { provider } = await ctx.params;
  const settings = await getSettings();
  if (!settings) return new Response("Not set up", { status: 503 });
  try {
    const postback = await readPostback(provider, req, settings);
    if (!postback) return new Response("Not found", { status: 404 });
    const outcomes = [];
    for (const ev of postback.events) outcomes.push(await applyEvent(provider, ev));
    await logEvent(provider, postback.event, outcomes.join("; "), postback.payload);
    return new Response(postback.reply, { headers: { "content-type": "text/plain" } });
  } catch (e) {
    if (e instanceof Unauthorized) {
      await logEvent(provider, "rejected", "signature or key did not match", {});
      return new Response("Forbidden", { status: 403 });
    }
    throw e;
  }
}

export const GET = handle;
export const POST = handle;
