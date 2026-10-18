import Link from "next/link";
import { requireCreator } from "@/lib/auth";
import { fanStatuses, listFans, statusNames, type FanStatus } from "@/lib/fans";
import { dateFmt } from "@/lib/format";
import { money } from "@/lib/plans";
import { PageTitle } from "@/components/studio-ui";

export const metadata = { title: "Fans" };

export default async function Fans({ searchParams }: PageProps<"/studio/fans">) {
  await requireCreator();
  const q = await searchParams;
  const status = fanStatuses.includes(q.status as FanStatus) ? (q.status as FanStatus) : null;
  const search = String(q.q ?? "").trim().toLowerCase();
  const all = await listFans();
  const fans = all.filter((f) => (!status || f.status === status) && (!search || f.email.includes(search) || f.handle.toLowerCase().includes(search)));
  const count = (s: FanStatus) => all.filter((f) => f.status === s).length;
  const exportHref = `/studio/fans/export${status ? `?status=${status}` : ""}`;

  return (
    <>
      <PageTitle title="Fans" lead="Everyone who signed up, what they pay and where they came from. The list is yours: export it any time." />
      <div className="mb-5 flex flex-wrap gap-2">
        <Link href="/studio/fans" className={`rounded-full px-4 py-2 text-sm ${!status ? "bg-accent text-on-accent" : "bg-surface text-muted"}`}>
          All ({all.length})
        </Link>
        {fanStatuses.map((s) => (
          <Link key={s} href={`/studio/fans?status=${s}`} className={`rounded-full px-4 py-2 text-sm ${status === s ? "bg-accent text-on-accent" : "bg-surface text-muted"}`}>
            {statusNames[s]} ({count(s)})
          </Link>
        ))}
      </div>
      <div className="mb-5 flex flex-wrap gap-3">
        <form className="flex grow gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" defaultValue={search} placeholder="Search email or name" className="field" aria-label="Search fans" />
          <button className="btn-ghost">Search</button>
        </form>
        <a href={exportHref} className="btn">
          Export CSV
        </a>
      </div>
      <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[46rem] text-left text-sm">
          <thead className="text-muted">
            <tr className="border-b border-line">
              <th className="p-4 font-medium">Fan</th>
              <th className="p-4 font-medium">Status</th>
              <th className="p-4 font-medium">Plan</th>
              <th className="p-4 font-medium">Joined</th>
              <th className="p-4 font-medium">Spent</th>
              <th className="p-4 font-medium">Source</th>
              <th className="p-4 font-medium">Emails</th>
            </tr>
          </thead>
          <tbody>
            {fans.length === 0 && (
              <tr>
                <td colSpan={7} className="p-6 text-center text-muted">
                  No fans here yet.
                </td>
              </tr>
            )}
            {fans.map((f) => (
              <tr key={f.id} className="border-b border-line last:border-0">
                <td className="p-4">
                  <span className="block font-medium">{f.handle}</span>
                  <span className="text-muted">{f.email}</span>
                </td>
                <td className="p-4">{statusNames[f.status]}</td>
                <td className="p-4 capitalize text-muted">{f.tier ? `${f.tier} · ${f.plan}` : "—"}</td>
                <td className="p-4 text-muted">{dateFmt.format(f.created_at)}</td>
                <td className="p-4">{money(f.spent)}</td>
                <td className="p-4 text-muted">{f.source}</td>
                <td className="p-4 text-muted">{f.marketing ? "Yes" : "No"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
