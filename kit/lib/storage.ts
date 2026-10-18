import "server-only";
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

// Where photos are kept. In production that is a Bunny.net storage zone (its terms allow adult
// content); locally, or when Bunny isn't configured, files go to a folder on disk.
//
// Bunny settings (all from the Bunny dashboard):
//   BUNNY_STORAGE_ZONE   storage zone name
//   BUNNY_STORAGE_KEY    the zone's password ("FTP & API access")
//   BUNNY_STORAGE_HOST   region host, e.g. storage.bunnycdn.com or ny.storage.bunnycdn.com
//   BUNNY_CDN_URL        the pull zone linked to the storage zone, e.g. https://example.b-cdn.net
//   BUNNY_TOKEN_KEY      the pull zone's "Token authentication" key, so locked photos need a signed link

export type Delivery = { kind: "file"; body: Buffer } | { kind: "redirect"; url: string };

const bunny = process.env.BUNNY_STORAGE_ZONE && process.env.BUNNY_STORAGE_KEY;
// The comment keeps the bundler from copying the whole project into the build to "trace" this folder.
const localDir = path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.STORAGE_DIR ?? "data/media");

function bunnyUrl(key: string) {
  const host = process.env.BUNNY_STORAGE_HOST ?? "storage.bunnycdn.com";
  return `https://${host}/${process.env.BUNNY_STORAGE_ZONE}/${key}`;
}

function localPath(key: string) {
  const full = path.resolve(localDir, key);
  if (!full.startsWith(localDir + path.sep)) throw new Error("Bad storage key");
  return full;
}

export async function put(key: string, body: Buffer, contentType: string) {
  if (bunny) {
    const res = await fetch(bunnyUrl(key), {
      method: "PUT",
      headers: { AccessKey: process.env.BUNNY_STORAGE_KEY!, "Content-Type": contentType },
      body: new Uint8Array(body),
    });
    if (!res.ok) throw new Error(`Bunny upload failed: ${res.status}`);
    return;
  }
  const file = localPath(key);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, body);
}

export async function remove(key: string) {
  if (bunny) {
    const res = await fetch(bunnyUrl(key), { method: "DELETE", headers: { AccessKey: process.env.BUNNY_STORAGE_KEY! } });
    if (!res.ok && res.status !== 404) throw new Error(`Bunny delete failed: ${res.status}`);
    return;
  }
  await rm(localPath(key), { force: true });
}

// How to hand a stored file to a browser that is allowed to see it. With a Bunny pull zone the
// browser is sent to a CDN link that stops working after a few minutes, so it can't be shared.
export async function deliver(key: string, ttlSeconds = 600): Promise<Delivery> {
  const cdn = process.env.BUNNY_CDN_URL;
  if (bunny && cdn) {
    const urlPath = `/${key}`;
    const tokenKey = process.env.BUNNY_TOKEN_KEY;
    if (!tokenKey) return { kind: "redirect", url: `${cdn}${urlPath}` };
    // Bunny's basic token authentication: base64url(sha256(key + path + expires)).
    const expires = Math.floor(Date.now() / 1000) + ttlSeconds;
    const token = createHash("sha256").update(tokenKey + urlPath + expires).digest("base64url");
    return { kind: "redirect", url: `${cdn}${urlPath}?token=${token}&expires=${expires}` };
  }
  if (bunny) {
    const res = await fetch(bunnyUrl(key), { headers: { AccessKey: process.env.BUNNY_STORAGE_KEY! } });
    if (!res.ok) throw new Error(`Bunny read failed: ${res.status}`);
    return { kind: "file", body: Buffer.from(await res.arrayBuffer()) };
  }
  return { kind: "file", body: await readFile(localPath(key)) };
}
