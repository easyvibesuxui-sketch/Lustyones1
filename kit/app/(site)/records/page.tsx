import { redirect } from "next/navigation";
import { getSettings } from "@/lib/settings";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";

export const metadata = { title: "18 U.S.C. 2257 statement" };

export default async function Records() {
  const s = await getSettings();
  if (!s) redirect("/setup");
  return (
    <>
      <SiteHeader s={s} />
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="font-display text-5xl font-semibold">18 U.S.C. 2257 record-keeping statement</h1>
        <p className="mt-6 leading-relaxed text-muted">
          All persons who appear in any visual depiction of actual or simulated sexually explicit conduct on this site were at least eighteen years of age when the depictions were created. Records required by 18 U.S.C. §2257 and 28 C.F.R. Part 75 for all materials on this site are kept by the custodian of records:
        </p>
        <p className="card mt-6 whitespace-pre-line">{s.custodian || "Custodian of records details have not been added yet."}</p>
      </main>
      <SiteFooter s={s} />
    </>
  );
}
