import Link from "next/link";
import type { Post } from "@/lib/content";
import { dateFmt } from "@/lib/format";
import { canSee, tierNames, type TierId } from "@/lib/plans";
import { LockIcon } from "./site-chrome";

// One post in the feed. Without access a visitor only ever gets the blurred previews.
export function PostCard({ post, tier, all = false }: { post: Post; tier: TierId | null; all?: boolean }) {
  const open = canSee(tier, post.visibility);
  const shown = all ? post.media : post.media.slice(0, 4);
  return (
    <article className="card p-0">
      <header className="flex items-center justify-between gap-3 px-5 pt-5 text-sm text-muted">
        <span>
          {post.hidden && <span className="mr-2 rounded-full bg-danger/15 px-2.5 py-1 text-xs text-danger">Hidden: report under review</span>}
          {post.pinned && <span className="mr-2 rounded-full bg-raised px-2.5 py-1 text-xs text-text">Pinned</span>}
          {dateFmt.format(post.created_at)}
        </span>
        {post.visibility !== "public" && <span className="rounded-full border border-line px-2.5 py-1 text-xs">{tierNames[post.visibility]}</span>}
      </header>
      {post.caption && <p className="whitespace-pre-line px-5 pt-3">{post.caption}</p>}
      {shown.length > 0 && (
        <div className={`mt-4 grid gap-1 ${shown.length > 1 ? "grid-cols-2" : ""}`}>
          {shown.map((m, i) => (
            <div key={m.id} className={`relative overflow-hidden bg-raised ${shown.length === 1 ? "" : "aspect-square"} ${i === 0 && shown.length === 3 ? "row-span-2 aspect-auto" : ""}`}>
              <img
                src={open ? `/media/${m.id}` : `/media/${m.id}?v=preview`}
                alt=""
                width={m.width}
                height={m.height}
                loading="lazy"
                className={`size-full ${shown.length === 1 ? "h-auto max-h-[80vh] object-contain" : "object-cover"}`}
              />
              {!open && i === 0 && (
                <Link href={`/join?tier=${post.visibility === "vip" ? "vip" : "fan"}`} className="absolute inset-0 grid place-items-center bg-bg/30 text-center">
                  <span className="grid justify-items-center gap-2">
                    <LockIcon size={28} />
                    <span className="btn min-h-10 px-5">Unlock with {tierNames[post.visibility === "vip" ? "vip" : "fan"]}</span>
                  </span>
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
      <footer className="flex items-center justify-between px-5 py-4 text-sm text-muted">
        <span>
          {post.media.length} photo{post.media.length === 1 ? "" : "s"}
          {post.media.length > shown.length && (
            <>
              {" · "}
              <Link href={`/p/${post.id}`} className="link">
                +{post.media.length - shown.length} more
              </Link>
            </>
          )}
        </span>
        <Link href={`/report?post=${post.id}`} className="hover:text-text">
          Report
        </Link>
      </footer>
    </article>
  );
}
