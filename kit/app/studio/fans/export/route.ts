import { getUser } from "@/lib/auth";
import { fanStatuses, fansCsv, listFans, type FanStatus } from "@/lib/fans";

export async function GET(req: Request) {
  if ((await getUser())?.role !== "creator") return new Response("Forbidden", { status: 403 });
  const status = new URL(req.url).searchParams.get("status") as FanStatus | null;
  const fans = (await listFans()).filter((f) => !status || !fanStatuses.includes(status) || f.status === status);
  const day = new Date().toISOString().slice(0, 10);
  return new Response("﻿" + fansCsv(fans), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="fans-${status ?? "all"}-${day}.csv"`,
      "cache-control": "no-store",
    },
  });
}
