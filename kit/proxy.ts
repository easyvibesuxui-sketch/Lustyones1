import { NextResponse, type NextRequest } from "next/server";

// Remembers where a visitor came from (a link like /?ref=reddit) for 30 days, so the fan list
// can show which platform brings paying members.
export function proxy(req: NextRequest) {
  const ref = req.nextUrl.searchParams.get("ref");
  const res = NextResponse.next();
  if (ref && /^[a-z0-9_-]{1,24}$/i.test(ref) && !req.cookies.has("ref")) {
    res.cookies.set("ref", ref.toLowerCase(), { maxAge: 30 * 86400, sameSite: "lax", httpOnly: true, path: "/" });
  }
  return res;
}

export const config = { matcher: "/" };
