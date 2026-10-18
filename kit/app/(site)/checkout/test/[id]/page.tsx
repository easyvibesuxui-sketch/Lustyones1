import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { applyEvent, logEvent } from "@/lib/payments";
import { money } from "@/lib/plans";
import { getSettings } from "@/lib/settings";
import { AuthShell } from "@/components/auth-shell";

export const metadata = { title: "Test payment" };

// Stands in for the processor's payment page while the site is in test mode.
export default async function TestCheckout({ params }: PageProps<"/checkout/test/[id]">) {
  const { id } = await params;
  const s = await getSettings();
  if (!s || s.processor !== "test") notFound();
  const user = await requireUser(`/checkout/test/${id}`);
  const [c] = await sql<{ id: string; amount: string; status: string }[]>`
    select id, amount, status from checkouts where id = ${id} and user_id = ${user.id} and provider = 'test'`;
  if (!c) notFound();

  async function pay() {
    "use server";
    const settings = await getSettings();
    const me = await requireUser("/");
    if (settings?.processor !== "test") notFound();
    const [own] = await sql`select 1 from checkouts where id = ${id} and user_id = ${me.id}`;
    if (!own) notFound();
    const outcome = await applyEvent("test", { kind: "sale", checkoutId: id, ref: `test-${id}`, txn: `test-${id}`, amount: 0 });
    await logEvent("test", "sale", outcome, { checkout: id });
    redirect("/?welcome=1");
  }

  return (
    <AuthShell title="Test payment" siteName={s.site_name}>
      <p className="text-muted">The site is in test mode, so this page stands in for the payment page. Nothing is charged.</p>
      <p className="mt-4 font-display text-4xl font-semibold">{money(Number(c.amount))}</p>
      {c.status === "open" ? (
        <form action={pay} className="mt-6">
          <button className="btn w-full">Simulate a successful payment</button>
        </form>
      ) : (
        <p className="mt-6 text-ok">This checkout is already paid.</p>
      )}
    </AuthShell>
  );
}
