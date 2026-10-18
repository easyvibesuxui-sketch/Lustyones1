import { requireCreator } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { ActionForm } from "@/components/action-form";
import { PageTitle, Section } from "@/components/studio-ui";
import { changePassword } from "../../(site)/auth-actions";
import { saveProfile, signOutOthers, uploadSiteImage } from "../actions";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireCreator();
  const s = (await getSettings())!;
  const v = s.updated_at.getTime();
  return (
    <>
      <PageTitle title="Settings" />
      <Section title="Profile">
        <ActionForm action={saveProfile} submit="Save">
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className="label">Site name</span>
              <input className="field" name="site_name" maxLength={60} defaultValue={s.site_name} required />
            </label>
            <label>
              <span className="label">Handle</span>
              <input className="field" name="handle" maxLength={30} defaultValue={s.handle} />
            </label>
          </div>
          <label>
            <span className="label">Tagline</span>
            <input className="field" name="tagline" maxLength={160} defaultValue={s.tagline} />
          </label>
          <label>
            <span className="label">About</span>
            <textarea className="field min-h-32" name="bio" maxLength={2000} defaultValue={s.bio} />
          </label>
          <label className="flex items-center gap-3">
            <input type="color" name="accent" defaultValue={s.accent} className="h-11 w-16 cursor-pointer rounded-lg border border-line bg-bg" />
            <span className="text-sm text-muted">Accent colour (buttons and highlights)</span>
          </label>
        </ActionForm>
      </Section>

      <div className="mb-6 grid gap-6 md:grid-cols-2">
        {(["avatar", "cover"] as const).map((slot) => {
          const key = slot === "avatar" ? s.avatar_key : s.cover_key;
          return (
            <section key={slot} className="card">
              <h2 className="font-display text-3xl font-semibold">{slot === "avatar" ? "Profile photo" : "Cover photo"}</h2>
              <div className={`mt-4 overflow-hidden bg-raised ${slot === "avatar" ? "size-28 rounded-full" : "aspect-[12/5] rounded-2xl"}`}>
                {key && <img src={`/site-media/${slot}?v=${v}`} alt="" className="size-full object-cover" />}
              </div>
              <ActionForm action={uploadSiteImage} submit="Upload" variant="btn-ghost" className="mt-4 grid gap-3">
                <input type="hidden" name="slot" value={slot} />
                <input type="file" name="image" accept="image/jpeg,image/png,image/webp" required className="text-sm" aria-label={`${slot} photo`} />
              </ActionForm>
            </section>
          );
        })}
      </div>

      <Section title="Studio password">
        <ActionForm action={changePassword} submit="Change password" variant="btn-ghost" resetOnSuccess>
          <label>
            <span className="label">Current password</span>
            <input className="field" type="password" name="current" autoComplete="current-password" required />
          </label>
          <label>
            <span className="label">New password (12+ characters recommended)</span>
            <input className="field" type="password" name="password" minLength={10} autoComplete="new-password" required />
          </label>
        </ActionForm>
        <div className="mt-6 border-t border-line pt-6">
          <ActionForm action={signOutOthers} submit="Sign out all other devices" variant="btn-ghost" />
        </div>
      </Section>

      <Section title="Your data" lead="Everything on the site belongs to you. Download it as one file: settings, posts, fans, memberships and payments. Photos stay in your storage account.">
        <a href="/studio/export" className="btn">
          Download all data (JSON)
        </a>
      </Section>
    </>
  );
}
