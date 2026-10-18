"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  clearFailures,
  endOtherSessions,
  endSession,
  getUser,
  hashPassword,
  loginKey,
  recordFailure,
  startSession,
  tooManyTries,
  validEmail,
  verifyPassword,
} from "@/lib/auth";
import { sql } from "@/lib/db";
import type { FormState } from "@/components/action-form";

// Only same-site paths are followed after signing in.
const safeNext = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") ? s : "/";
};

export async function signUp(_: FormState, data: FormData): Promise<FormState> {
  const email = String(data.get("email") ?? "").trim().toLowerCase();
  const password = String(data.get("password") ?? "");
  const handle = String(data.get("handle") ?? "").trim().replace(/^@/, "").slice(0, 30);
  if (!validEmail(email)) return { error: "Enter a valid email address." };
  if (password.length < 10) return { error: "Use at least 10 characters for the password." };
  if (data.get("adult") !== "on") return { error: "You must confirm you are 18 or older." };
  if (data.get("terms") !== "on") return { error: "Please accept the terms to continue." };
  const ref = (await cookies()).get("ref")?.value ?? "direct";
  const [user] = await sql<{ id: string }[]>`
    insert into users (email, password_hash, role, handle, marketing, source)
    values (${email}, ${await hashPassword(password)}, 'fan', ${handle || email.split("@")[0]}, ${data.get("marketing") === "on"}, ${ref})
    on conflict (email) do nothing returning id`;
  if (!user) return { error: "That email already has an account. Sign in instead." };
  await startSession(user.id);
  redirect(safeNext(data.get("next")));
}

export async function signIn(_: FormState, data: FormData): Promise<FormState> {
  const email = String(data.get("email") ?? "").trim().toLowerCase();
  const password = String(data.get("password") ?? "");
  const key = await loginKey(email);
  if (tooManyTries(key)) return { error: "Too many attempts. Wait 15 minutes and try again." };
  const [user] = await sql<{ id: string; password_hash: string; role: string }[]>`select id, password_hash, role from users where email = ${email}`;
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    recordFailure(key);
    return { error: "Email or password is wrong." };
  }
  clearFailures(key);
  await startSession(user.id);
  const next = safeNext(data.get("next"));
  redirect(next === "/" && user.role === "creator" ? "/studio" : next);
}

export async function signOut() {
  await endSession();
  redirect("/");
}

export async function changePassword(_: FormState, data: FormData): Promise<FormState> {
  const user = await getUser();
  if (!user) return { error: "Sign in first." };
  const current = String(data.get("current") ?? "");
  const next = String(data.get("password") ?? "");
  const [row] = await sql<{ password_hash: string }[]>`select password_hash from users where id = ${user.id}`;
  if (!(await verifyPassword(current, row.password_hash))) return { error: "The current password is wrong." };
  if (next.length < 10) return { error: "Use at least 10 characters for the new password." };
  await sql`update users set password_hash = ${await hashPassword(next)} where id = ${user.id}`;
  await endOtherSessions(user.id);
  return { ok: "Password changed. Other devices were signed out." };
}

export async function deleteAccount(_: FormState, data: FormData): Promise<FormState> {
  const user = await getUser();
  if (!user || user.role !== "fan") return { error: "Only fan accounts can be deleted here." };
  const [row] = await sql<{ password_hash: string }[]>`select password_hash from users where id = ${user.id}`;
  if (!(await verifyPassword(String(data.get("password") ?? ""), row.password_hash))) return { error: "The password is wrong." };
  await sql`delete from users where id = ${user.id}`;
  (await cookies()).delete("session");
  redirect("/");
}
