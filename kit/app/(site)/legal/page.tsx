import { redirect } from "next/navigation";
import { defaultPrivacy, defaultTerms } from "@/lib/legal-defaults";
import { getSettings } from "@/lib/settings";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";

export const metadata = { title: "Terms and privacy" };

export default async function Legal() {
  const s = await getSettings();
  if (!s) redirect("/setup");
  return (
    <>
      <SiteHeader s={s} />
      <main className="mx-auto grid max-w-3xl gap-12 px-4 py-10">
        <section id="terms">
          <h1 className="font-display text-5xl font-semibold">Terms</h1>
          <p className="mt-6 whitespace-pre-line leading-relaxed text-muted">{s.terms || defaultTerms(s.site_name, s.support_email)}</p>
        </section>
        <section id="privacy">
          <h2 className="font-display text-5xl font-semibold">Privacy</h2>
          <p className="mt-6 whitespace-pre-line leading-relaxed text-muted">{s.privacy || defaultPrivacy(s.site_name, s.support_email)}</p>
        </section>
      </main>
      <SiteFooter s={s} />
    </>
  );
}
