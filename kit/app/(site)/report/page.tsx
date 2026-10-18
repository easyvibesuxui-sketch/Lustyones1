import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { ActionForm, type FormState } from "@/components/action-form";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";

export const metadata = { title: "Report content" };

// Reports for these reasons take the post off the site at once, until the creator reviews it.
const urgent = 2;
const reasons = [
  "Someone shown may be under 18",
  "Someone shown did not consent",
  "It is my content, posted without permission",
  "Illegal content",
  "Something else",
];

async function sendReport(_: FormState, data: FormData): Promise<FormState> {
  "use server";
  const reason = String(data.get("reason") ?? "");
  if (!reasons.includes(reason)) return { error: "Choose a reason." };
  const post = String(data.get("post") ?? "");
  const [exists] = /^[0-9a-f-]{36}$/.test(post) ? await sql`select 1 from posts where id = ${post}` : [];
  await sql`
    insert into reports (post_id, reason, details, contact)
    values (${exists ? post : null}, ${reason}, ${String(data.get("details") ?? "").slice(0, 4000)}, ${String(data.get("contact") ?? "").slice(0, 200)})`;
  if (exists && reasons.indexOf(reason) < urgent) await sql`update posts set hidden = true where id = ${post}`;
  return { ok: "Thank you. The report was sent and will be reviewed." };
}

// Anyone, signed in or not, can report a post. Reports land in Studio → Compliance.
export default async function Report({ searchParams }: PageProps<"/report">) {
  const s = await getSettings();
  if (!s) redirect("/setup");
  const post = String((await searchParams).post ?? "");
  return (
    <>
      <SiteHeader s={s} />
      <main className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="font-display text-5xl font-semibold">Report content</h1>
        <p className="mt-4 text-muted">Reports are reviewed within 7 days. Content that may involve a minor or lack of consent is taken down while it is checked.</p>
        <div className="card mt-8">
          <ActionForm action={sendReport} submit="Send report" resetOnSuccess>
            <input type="hidden" name="post" value={post} />
            <fieldset className="grid gap-2">
              <legend className="label">Reason</legend>
              {reasons.map((r) => (
                <label key={r} className="flex gap-3">
                  <input type="radio" name="reason" value={r} required className="accent-accent" />
                  <span>{r}</span>
                </label>
              ))}
            </fieldset>
            <label>
              <span className="label">Details{post ? "" : " (which post, links)"}</span>
              <textarea className="field min-h-28" name="details" maxLength={4000} />
            </label>
            <label>
              <span className="label">Your email, if you want an answer (optional)</span>
              <input className="field" name="contact" maxLength={200} />
            </label>
          </ActionForm>
        </div>
      </main>
      <SiteFooter s={s} />
    </>
  );
}
