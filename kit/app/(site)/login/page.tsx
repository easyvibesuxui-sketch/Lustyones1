import Link from "next/link";
import { redirect } from "next/navigation";
import { getSettings } from "@/lib/settings";
import { ActionForm } from "@/components/action-form";
import { AuthShell } from "@/components/auth-shell";
import { signIn } from "../auth-actions";

export const metadata = { title: "Sign in" };

export default async function Login({ searchParams }: PageProps<"/login">) {
  const s = await getSettings();
  if (!s) redirect("/setup");
  const next = String((await searchParams).next ?? "/");
  return (
    <AuthShell title="Sign in" siteName={s.site_name}>
      <ActionForm action={signIn} submit="Sign in">
        <input type="hidden" name="next" value={next} />
        <label>
          <span className="label">Email</span>
          <input className="field" type="email" name="email" autoComplete="email" required />
        </label>
        <label>
          <span className="label">Password</span>
          <input className="field" type="password" name="password" autoComplete="current-password" required />
        </label>
      </ActionForm>
      <p className="mt-6 text-sm text-muted">
        New here?{" "}
        <Link href={`/signup?next=${encodeURIComponent(next)}`} className="link">
          Create an account
        </Link>
        {s.support_email && (
          <>
            {" · "}Forgot your password? Write to{" "}
            <a href={`mailto:${s.support_email}`} className="link">
              {s.support_email}
            </a>
          </>
        )}
      </p>
    </AuthShell>
  );
}
