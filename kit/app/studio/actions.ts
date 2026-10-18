"use server";

import { revalidatePath } from "next/cache";
import { randomBytes, randomUUID } from "node:crypto";
import { endOtherSessions, requireCreator, validEmail } from "@/lib/auth";
import { sql } from "@/lib/db";
import { processPhoto, processSiteImage } from "@/lib/images";
import { processors } from "@/lib/payments";
import { planIds, type Bundles, type Visibility } from "@/lib/plans";
import { getSettings, type ProcessorId } from "@/lib/settings";
import { put, remove } from "@/lib/storage";
import type { FormState } from "@/components/action-form";

// Every action here checks the creator's session itself: a Server Action is a public endpoint.

const text = (data: FormData, name: string, max: number) => String(data.get(name) ?? "").trim().slice(0, max);
const visibilities: Visibility[] = ["public", "fan", "vip"];
const maxPhotoBytes = 25 * 1024 * 1024;

function price(v: FormDataEntryValue | null, min = 0) {
  const n = Math.round(Number(v) * 100) / 100;
  return Number.isFinite(n) && n >= min && n <= 1000 ? n : null;
}

function int(v: FormDataEntryValue | null, min: number, max: number) {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
}

// ---- Posts

export async function createPost(_: FormState, data: FormData): Promise<FormState> {
  await requireCreator();
  const files = data.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  const visibility = String(data.get("visibility")) as Visibility;
  if (!files.length) return { error: "Add at least one photo." };
  if (files.length > 20) return { error: "Up to 20 photos per post." };
  if (!visibilities.includes(visibility)) return { error: "Choose who can see the post." };
  if (files.some((f) => f.size > maxPhotoBytes)) return { error: "Each photo must be under 25 MB." };

  const postId = randomUUID();
  const stored: string[] = [];
  try {
    const rows: { id: string; post_id: string; position: number; key: string; preview_key: string; width: number; height: number; bytes: number }[] = [];
    for (const [i, file] of files.entries()) {
      const photo = await processPhoto(Buffer.from(await file.arrayBuffer()));
      const mediaId = randomUUID();
      const key = `posts/${postId}/${mediaId}.webp`;
      const previewKey = `posts/${postId}/${mediaId}.preview.webp`;
      await put(key, photo.full, "image/webp");
      stored.push(key);
      await put(previewKey, photo.preview, "image/webp");
      stored.push(previewKey);
      rows.push({ id: mediaId, post_id: postId, position: i, key, preview_key: previewKey, width: photo.width, height: photo.height, bytes: photo.full.length });
    }
    await sql.begin(async (tx) => {
      await tx`insert into posts (id, caption, visibility, pinned) values (${postId}, ${text(data, "caption", 4000)}, ${visibility}, ${data.get("pinned") === "on"})`;
      await tx`insert into media ${tx(rows)}`;
    });
  } catch (e) {
    await Promise.allSettled(stored.map(remove));
    console.error(e);
    return { error: "A photo couldn't be read. Use JPEG, PNG or WebP files." };
  }
  revalidatePath("/studio/posts");
  return { ok: `Posted ${files.length} photo${files.length === 1 ? "" : "s"}.` };
}

export async function updatePost(_: FormState, data: FormData): Promise<FormState> {
  await requireCreator();
  const id = String(data.get("id"));
  const visibility = String(data.get("visibility")) as Visibility;
  if (!visibilities.includes(visibility)) return { error: "Choose who can see the post." };
  await sql`update posts set caption = ${text(data, "caption", 4000)}, visibility = ${visibility}, pinned = ${data.get("pinned") === "on"} where id = ${id}`;
  revalidatePath("/studio/posts");
  return { ok: "Saved." };
}

async function deletePostFiles(id: string) {
  const media = await sql<{ key: string; preview_key: string }[]>`select key, preview_key from media where post_id = ${id}`;
  await sql`delete from posts where id = ${id}`;
  await Promise.allSettled(media.flatMap((m) => [remove(m.key), remove(m.preview_key)]));
}

export async function deletePost(_: FormState, data: FormData): Promise<FormState> {
  await requireCreator();
  await deletePostFiles(String(data.get("id")));
  revalidatePath("/studio/posts");
  return { ok: "Deleted." };
}

// ---- Profile and look

export async function saveProfile(_: FormState, data: FormData): Promise<FormState> {
  await requireCreator();
  const name = text(data, "site_name", 60);
  const accent = text(data, "accent", 7);
  if (!name) return { error: "The site needs a name." };
  if (!/^#[0-9a-f]{6}$/i.test(accent)) return { error: "Pick an accent colour." };
  await sql`
    update settings set site_name = ${name}, handle = ${text(data, "handle", 30).replace(/^@/, "")}, tagline = ${text(data, "tagline", 160)},
      bio = ${text(data, "bio", 2000)}, accent = ${accent}, updated_at = now()
    where id = 1`;
  revalidatePath("/", "layout");
  return { ok: "Saved." };
}

export async function uploadSiteImage(_: FormState, data: FormData): Promise<FormState> {
  await requireCreator();
  const slot = String(data.get("slot"));
  const file = data.get("image");
  if (slot !== "avatar" && slot !== "cover") return { error: "Unknown image." };
  if (!(file instanceof File) || !file.size) return { error: "Choose a photo." };
  if (file.size > maxPhotoBytes) return { error: "The photo must be under 25 MB." };
  let body: Buffer;
  try {
    body = await processSiteImage(Buffer.from(await file.arrayBuffer()), slot);
  } catch {
    return { error: "That file couldn't be read as a photo." };
  }
  const key = `site/${slot}-${randomUUID()}.webp`;
  await put(key, body, "image/webp");
  const s = await getSettings();
  const old = slot === "avatar" ? s?.avatar_key : s?.cover_key;
  if (slot === "avatar") await sql`update settings set avatar_key = ${key}, updated_at = now() where id = 1`;
  else await sql`update settings set cover_key = ${key}, updated_at = now() where id = 1`;
  if (old) await remove(old).catch(() => {});
  revalidatePath("/", "layout");
  return { ok: "Updated." };
}

export async function signOutOthers(): Promise<FormState> {
  const user = await requireCreator();
  await endOtherSessions(user.id);
  return { ok: "Every other device was signed out." };
}

// ---- Memberships

export async function savePricing(_: FormState, data: FormData): Promise<FormState> {
  await requireCreator();
  const tiers = { fan: price(data.get("tier_fan"), 3), vip: price(data.get("tier_vip")) };
  if (tiers.fan === null) return { error: "The Fan price must be between $3 and $1000." };
  if (tiers.vip === null || (tiers.vip > 0 && tiers.vip <= tiers.fan)) return { error: "VIP must cost more than Fan, or 0 to switch VIP off." };
  const bundles = {} as Bundles;
  for (const id of planIds) {
    const pct = id === "month" ? 0 : int(data.get(`pct_${id}`), 0, 80);
    if (pct === null) return { error: "Discounts must be between 0 and 80%." };
    bundles[id] = { on: id === "month" || data.get(`on_${id}`) === "on", pct };
  }
  const trial = { on: data.get("trial_on") === "on", days: int(data.get("trial_days"), 1, 30), price: price(data.get("trial_price"), 0.95) };
  if (trial.days === null || trial.price === null) return { error: "A trial lasts 1–30 days and costs at least $0.95." };
  await sql`update settings set tiers = ${sql.json(tiers)}, bundles = ${sql.json(bundles)}, trial = ${sql.json(trial)}, updated_at = now() where id = 1`;
  revalidatePath("/studio/memberships");
  return { ok: "Prices saved. They apply to new members; current members keep their price." };
}

export async function addCode(_: FormState, data: FormData): Promise<FormState> {
  await requireCreator();
  const code = text(data, "code", 32).toUpperCase();
  const pct = int(data.get("pct"), 1, 90);
  if (!/^[A-Z0-9_-]{3,32}$/.test(code)) return { error: "Codes use 3–32 letters, numbers, - or _." };
  if (pct === null) return { error: "The discount must be 1–90%." };
  const added = await sql`insert into codes (code, pct) values (${code}, ${pct}) on conflict do nothing returning code`;
  if (!added.length) return { error: "That code already exists." };
  revalidatePath("/studio/memberships");
  return { ok: `${code} added.` };
}

export async function toggleCode(_: FormState, data: FormData): Promise<FormState> {
  await requireCreator();
  await sql`update codes set active = not active where code = ${String(data.get("code"))}`;
  revalidatePath("/studio/memberships");
}

// ---- Payments

export async function saveProcessor(_: FormState, data: FormData): Promise<FormState> {
  await requireCreator();
  const s = await getSettings();
  const id = String(data.get("processor")) as ProcessorId;
  if (!s || !(id in processors)) return { error: "Choose a payment processor." };
  const config: Record<string, string> = { ...s.processor_config };
  for (const field of processors[id].fields) {
    const value = text(data, field, 200);
    // Secret fields are shown empty; leaving one empty keeps what was saved before.
    if (value) config[field] = value;
  }
  config.webhookKey ??= randomBytes(18).toString("base64url");
  await sql`
    update settings set processor = ${id}, processor_config = ${sql.json(config)}, descriptor = ${text(data, "descriptor", 40)}, updated_at = now()
    where id = 1`;
  revalidatePath("/studio/payments");
  return { ok: "Saved." };
}

// ---- Compliance

export async function saveCompliance(_: FormState, data: FormData): Promise<FormState> {
  await requireCreator();
  const email = text(data, "support_email", 254);
  if (email && !validEmail(email)) return { error: "The support email isn't valid." };
  await sql`
    update settings set support_email = ${email}, custodian = ${text(data, "custodian", 2000)},
      terms = ${text(data, "terms", 30000)}, privacy = ${text(data, "privacy", 30000)}, updated_at = now()
    where id = 1`;
  revalidatePath("/studio/compliance");
  return { ok: "Saved." };
}

export async function resolveReport(_: FormState, data: FormData): Promise<FormState> {
  await requireCreator();
  const id = String(data.get("id"));
  const decision = String(data.get("decision"));
  const [report] = await sql<{ post_id: string | null }[]>`select post_id from reports where id = ${id}`;
  if (!report) return { error: "Report not found." };
  if (decision === "remove") {
    if (report.post_id) await deletePostFiles(report.post_id);
    await sql`update reports set status = 'removed' where id = ${id}`;
  } else {
    if (report.post_id) await sql`update posts set hidden = false where id = ${report.post_id}`;
    await sql`update reports set status = 'kept' where id = ${id}`;
  }
  revalidatePath("/studio/compliance");
}
