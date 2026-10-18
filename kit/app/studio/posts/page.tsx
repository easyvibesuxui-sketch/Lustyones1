import { requireCreator } from "@/lib/auth";
import { getFeed } from "@/lib/content";
import { dateFmt } from "@/lib/format";
import { tierNames, type Visibility } from "@/lib/plans";
import { ActionForm } from "@/components/action-form";
import { PageTitle, Section } from "@/components/studio-ui";
import { createPost, deletePost, updatePost } from "../actions";

export const metadata = { title: "Posts" };

const who: Record<Visibility, string> = { public: "Everyone (free preview post)", fan: `${tierNames.fan} and ${tierNames.vip} members`, vip: `${tierNames.vip} members only` };

function VisibilitySelect({ value }: { value?: Visibility }) {
  return (
    <label>
      <span className="label">Who can see it</span>
      <select name="visibility" defaultValue={value ?? "fan"} className="field">
        {(Object.keys(who) as Visibility[]).map((v) => (
          <option key={v} value={v}>
            {who[v]}
          </option>
        ))}
      </select>
    </label>
  );
}

export default async function Posts() {
  await requireCreator();
  const posts = await getFeed(true);
  return (
    <>
      <PageTitle
        title="Posts"
        lead="Photos are resized, stripped of camera data (location, phone model) and stored privately. Visitors without access only ever receive a heavily blurred copy."
      />
      <Section title="New post">
        <ActionForm action={createPost} submit="Publish" resetOnSuccess>
          <label>
            <span className="label">Photos (up to 20, JPEG/PNG/WebP)</span>
            <input type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple required className="field file:mr-4 file:rounded-full file:border-0 file:bg-raised file:px-4 file:py-2 file:text-text" />
          </label>
          <label>
            <span className="label">Caption</span>
            <textarea name="caption" maxLength={4000} className="field min-h-24" />
          </label>
          <VisibilitySelect />
          <label className="flex gap-3 text-sm">
            <input type="checkbox" name="pinned" className="accent-accent" /> Pin to the top of the feed
          </label>
        </ActionForm>
      </Section>

      <h2 className="mb-4 mt-10 font-display text-3xl font-semibold">Published ({posts.length})</h2>
      <div className="grid gap-4">
        {posts.length === 0 && <p className="text-muted">Nothing yet.</p>}
        {posts.map((post) => (
          <article key={post.id} className="card grid gap-5 p-5 md:grid-cols-[14rem_1fr]">
            <div className="grid grid-cols-3 gap-1 self-start overflow-hidden rounded-2xl">
              {post.media.slice(0, 6).map((m) => (
                <img key={m.id} src={`/media/${m.id}`} alt="" className="aspect-square size-full object-cover" loading="lazy" />
              ))}
            </div>
            <div>
              <p className="text-sm text-muted">
                {dateFmt.format(post.created_at)} · {post.media.length} photo{post.media.length === 1 ? "" : "s"}
                {post.hidden && <span className="ml-2 text-danger">Hidden while a report is reviewed (see Compliance)</span>}
              </p>
              <ActionForm action={updatePost} submit="Save" variant="btn-ghost" className="mt-3 grid gap-3">
                <input type="hidden" name="id" value={post.id} />
                <textarea name="caption" defaultValue={post.caption} maxLength={4000} className="field min-h-20" aria-label="Caption" />
                <VisibilitySelect value={post.visibility} />
                <label className="flex gap-3 text-sm">
                  <input type="checkbox" name="pinned" defaultChecked={post.pinned} className="accent-accent" /> Pinned
                </label>
              </ActionForm>
              <ActionForm action={deletePost} submit="Delete post" variant="btn-danger" confirm="Delete this post and its photos for good?" className="mt-3">
                <input type="hidden" name="id" value={post.id} />
              </ActionForm>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
