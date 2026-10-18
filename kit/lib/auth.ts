import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { sql } from "./db";
import type { TierId } from "./plans";

export type Role = "creator" | "fan";
export type User = { id: string; email: string; role: Role; handle: string; created_at: Date };

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number, opts: object) => Promise<Buffer>;
const cookieName = "session";
const sessionDays = 30;
const scryptOpts = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

// Passwords are stored as "scrypt$<salt>$<hash>", both base64.
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, 32, scryptOpts);
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const actual = await scryptAsync(password, Buffer.from(salt, "base64"), expected.length, scryptOpts);
  return timingSafeEqual(actual, expected);
}

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + sessionDays * 864e5);
  await sql`insert into sessions (token_hash, user_id, expires_at) values (${sha256(token)}, ${userId}, ${expires})`;
  const jar = await cookies();
  jar.set(cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  if (token) await sql`delete from sessions where token_hash = ${sha256(token)}`;
  jar.delete(cookieName);
}

// Signs the user out everywhere except, optionally, this browser.
export async function endOtherSessions(userId: string) {
  const token = (await cookies()).get(cookieName)?.value;
  await sql`delete from sessions where user_id = ${userId} and token_hash <> ${token ? sha256(token) : ""}`;
}

// The signed-in user, or null. Read once per request.
export const getUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return null;
  const [user] = await sql<User[]>`
    select u.id, u.email, u.role, u.handle, u.created_at
    from sessions s join users u on u.id = s.user_id
    where s.token_hash = ${sha256(token)} and s.expires_at > now()`;
  return user ?? null;
});

export async function requireCreator() {
  const user = await getUser();
  if (user?.role !== "creator") redirect("/login?next=/studio");
  return user;
}

export async function requireUser(next = "/") {
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

// The highest tier the user currently has access to, or null. The creator sees everything.
export const getAccess = cache(async (): Promise<TierId | null> => {
  const user = await getUser();
  if (!user) return null;
  if (user.role === "creator") return "vip";
  const rows = await sql<{ tier: TierId }[]>`
    select tier from subscriptions where user_id = ${user.id} and access_expires_at > now()`;
  if (rows.some((r) => r.tier === "vip")) return "vip";
  return rows.length ? "fan" : null;
});

// A small in-memory brake on password guessing: 8 failed tries per email and address per 15 minutes.
const failures = new Map<string, { count: number; until: number }>();

export async function loginKey(email: string) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  return `${ip}|${email.toLowerCase()}`;
}

export function tooManyTries(key: string) {
  const entry = failures.get(key);
  return !!entry && entry.count >= 8 && entry.until > Date.now();
}

export function recordFailure(key: string) {
  const entry = failures.get(key);
  const fresh = !entry || entry.until < Date.now();
  failures.set(key, { count: fresh ? 1 : entry.count + 1, until: Date.now() + 15 * 60e3 });
  if (failures.size > 10_000) failures.clear();
}

export function clearFailures(key: string) {
  failures.delete(key);
}

export const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 254;
