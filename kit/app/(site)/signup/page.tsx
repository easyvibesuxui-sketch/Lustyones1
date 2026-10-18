import Link from "next/link";
import { redirect } from "next/navigation";
import { getSettings } from "@/lib/settings";
import { ActionForm } from "@/components/action-form";
import { AuthShell } from "@/components/auth-shell";
import { signUp } from "../auth-actions";

export const metadata = { title: "Create account" };

export default async function Signup({ searchParams }: PageProps<"/signup">) {
  const s = await getSettings();
  if (!s) redirect("/setup");
  const next = String((await searchParams).next ?? "/");
  return (
    <AuthShell title="Create account" siteName={s.site_name}>
      <ActionForm action={signUp} submit="Create account">
        <input type="hidden" name="next" value={next} />
        <label>
          <span className="label">Email</span>
          <input className="field" type="email" name="email" autoComplete="email" required />
        </label>
        <label>
          <span className="label">Display name (optional)</span>
          <input className="field" name="handle" maxLength={30} autoComplete="nickname" />
        </label>
        <label>
          <span className="label">Password (10+ characters)</span>
          <input className="field" type="password" name="password" minLength={10} autoComplete="new-password" required />
        </label>
        <label className="flex gap-3 text-sm">
          <input type="checkbox" name="adult" required className="mt-1 accent-accent" />
          <span>I am 18 or older.</span>
        </label>
        <label className="flex gap-3 text-sm">
          <input type="checkbox" name="terms" required className="mt-1 accent-accent" />
          <span>
            I accept the{" "}
            <Link href="/legal#terms" className="link" target="_blank">
              terms
            </Link>{" "}
            and{" "}
            <Link href="/legal#privacy" className="link" target="_blank">
              privacy policy
            </Link>
            .
          </span>
        </label>
        <label className="flex gap-3 text-sm text-muted">
          <input type="checkbox" name="marketing" className="mt-1 accent-accent" />
          <span>Email me about new posts and offers. You can stop this any time.</span>
        </label>
      </ActionForm>
      <p className="mt-6 text-sm text-muted">
        Already a member?{" "}
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="link">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
