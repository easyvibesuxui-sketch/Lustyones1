import { redirect } from "next/navigation";
import { timingSafeEqual } from "node:crypto";
import { hashPassword, startSession, validEmail } from "@/lib/auth";
import { sql } from "@/lib/db";
import { ActionForm, type FormState } from "@/components/action-form";
import { AuthShell } from "@/components/auth-shell";

export const metadata = { title: "Set up your site" };

const creatorExists = async () => (await sql`select 1 from users where role = 'creator'`).length > 0;

function codeMatches(given: string) {
  const expected = process.env.SETUP_CODE ?? "";
  if (!expected) return process.env.NODE_ENV !== "production";
  return given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

async function setUp(_: FormState, data: FormData): Promise<FormState> {
  "use server";
  if (await creatorExists()) redirect("/login");
  if (!codeMatches(String(data.get("code") ?? ""))) return { error: "The setup code is wrong." };
  const name = String(data.get("name") ?? "").trim().slice(0, 60);
  const handle = String(data.get("handle") ?? "").trim().replace(/^@/, "").slice(0, 30);
  const email = String(data.get("email") ?? "").trim().toLowerCase();
  const password = String(data.get("password") ?? "");
  if (!name) return { error: "Enter the site name." };
  if (!validEmail(email)) return { error: "Enter a valid email address." };
  if (password.length < 12) return { error: "Use at least 12 characters for the studio password." };
  const id = await sql.begin(async (tx) => {
    await tx`insert into settings (site_name, handle, support_email) values (${name}, ${handle}, ${email}) on conflict (id) do nothing`;
    const [user] = await tx<{ id: string }[]>`
      insert into users (email, password_hash, role, handle) values (${email}, ${await hashPassword(password)}, 'creator', ${handle || name})
      returning id`;
    return user.id;
  });
  await startSession(id);
  redirect("/studio");
}

// First run: the creator names the site and creates the studio login. Needs the setup code the
// site was deployed with (SETUP_CODE), so nobody else can claim a freshly deployed site.
export default async function Setup() {
  if (await creatorExists()) redirect("/login");
  return (
    <AuthShell title="Set up your site" siteName="Welcome">
      <ActionForm action={setUp} submit="Create my site">
        <label>
          <span className="label">Setup code (from your handover email)</span>
          <input className="field" name="code" autoComplete="off" required={process.env.NODE_ENV === "production"} />
        </label>
        <label>
          <span className="label">Site name</span>
          <input className="field" name="name" maxLength={60} required />
        </label>
        <label>
          <span className="label">Handle (optional)</span>
          <input className="field" name="handle" maxLength={30} placeholder="yourname" />
        </label>
        <label>
          <span className="label">Your email (studio login)</span>
          <input className="field" type="email" name="email" autoComplete="email" required />
        </label>
        <label>
          <span className="label">Studio password (12+ characters)</span>
          <input className="field" type="password" name="password" minLength={12} autoComplete="new-password" required />
        </label>
      </ActionForm>
    </AuthShell>
  );
}
