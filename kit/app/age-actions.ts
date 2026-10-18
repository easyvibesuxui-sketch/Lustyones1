"use server";

import { cookies } from "next/headers";

// The visitor confirmed they are an adult. Remembered for a year on this browser.
export async function confirmAge() {
  (await cookies()).set("age_ok", "1", { maxAge: 365 * 86400, sameSite: "lax", httpOnly: true, path: "/" });
}
