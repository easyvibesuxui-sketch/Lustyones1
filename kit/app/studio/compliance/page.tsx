import Link from "next/link";
import { requireCreator } from "@/lib/auth";
import { sql } from "@/lib/db";
import { dateTimeFmt } from "@/lib/format";
import { defaultPrivacy, defaultTerms } from "@/lib/legal-defaults";
import { getSettings } from "@/lib/settings";
import { ActionForm } from "@/components/action-form";
import { PageTitle, Section } from "@/components/studio-ui";
import { resolveReport, saveCompliance } from "../actions";

export const metadata = { title: "Compliance" };

type Report = { id: string; post_id: string | null; reason: string; details: string; contact: string; status: string; created_at: Date };

export default async function Compliance() {
  await requireCreator();
  const s = (await getSettings())!;
  const reports = await sql<Report[]>`select * from reports order by (status = 'open') desc, created_at desc limit 100`;
  const open = reports.filter((r) => r.status === "open");
  return (
    <>
      <PageTitle
        title="Compliance"
        lead="What payment processors check before and after approving an adult site: a way to report content that is acted on quickly, 2257 records, clear terms and a support contact."
      />
      <Section
        title={`Reports${open.length ? ` (${open.length} open)` : ""}`}
        lead="Reports about age or consent hide the post at once. Review every report within 7 days: remove the post, or keep it if the report is wrong."
      >
        <ul className="grid gap-3">
          {reports.length === 0 && <li className="text-sm text-muted">No reports.</li>}
          {reports.map((r) => (
            <li key={r.id} className={`rounded-2xl p-4 ${r.status === "open" ? "bg-raised" : "border border-line text-muted"}`}>
              <p className="font-semibold">{r.reason}</p>
              <p className="mt-1 text-sm text-muted">
                {dateTimeFmt.format(r.created_at)}
                {r.post_id ? (
                  <>
                    {" · "}
                    <Link href={`/p/${r.post_id}`} className="link">
                      View post
                    </Link>
                  </>
                ) : (
                  " · post already removed or not given"
                )}
                {r.contact && ` · from ${r.contact}`}
              </p>
              {r.details && <p className="mt-2 whitespace-pre-line text-sm">{r.details}</p>}
              {r.status === "open" ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <ActionForm action={resolveReport} submit="Remove post" variant="btn-danger" confirm="Delete the reported post for good?">
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="decision" value="remove" />
                  </ActionForm>
                  <ActionForm action={resolveReport} submit="Keep post" variant="btn-ghost">
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="decision" value="keep" />
                  </ActionForm>
                </div>
              ) : (
                <p className="mt-2 text-sm">{r.status === "removed" ? "Post removed" : "Kept"}</p>
              )}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Site texts" lead="Shown on the Terms, Privacy and 2257 pages. Empty fields use a plain starting text; have a lawyer check what you publish.">
        <ActionForm action={saveCompliance} submit="Save">
          <label>
            <span className="label">Support email (shown to fans)</span>
            <input className="field" type="email" name="support_email" defaultValue={s.support_email} />
          </label>
          <label>
            <span className="label">2257 custodian of records (name and address)</span>
            <textarea className="field min-h-24" name="custodian" defaultValue={s.custodian} placeholder={"Custodian of Records\nCompany name\nStreet, City, Country"} />
          </label>
          <label>
            <span className="label">Terms</span>
            <textarea className="field min-h-48" name="terms" defaultValue={s.terms} placeholder={defaultTerms(s.site_name, s.support_email)} />
          </label>
          <label>
            <span className="label">Privacy</span>
            <textarea className="field min-h-48" name="privacy" defaultValue={s.privacy} placeholder={defaultPrivacy(s.site_name, s.support_email)} />
          </label>
        </ActionForm>
      </Section>
    </>
  );
}
