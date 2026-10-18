import "server-only";
import { deliver } from "./storage";

// Sends a stored file to the browser, or redirects it to a short-lived CDN link.
export async function serveStored(key: string, cache: "public" | "private") {
  const d = await deliver(key);
  const cacheControl = cache === "public" ? "public, max-age=86400" : "private, max-age=600";
  if (d.kind === "redirect") return new Response(null, { status: 302, headers: { location: d.url, "cache-control": "private, no-store" } });
  return new Response(new Uint8Array(d.body), {
    headers: { "content-type": "image/webp", "cache-control": cacheControl, "x-content-type-options": "nosniff" },
  });
}
