import "server-only";
import { cache } from "react";
import { sql } from "./db";
import type { Visibility } from "./plans";

export type Media = { id: string; width: number; height: number };
export type Post = { id: string; caption: string; visibility: Visibility; pinned: boolean; hidden: boolean; created_at: Date; media: Media[] };

// Posts, newest first with pinned ones on top. Posts hidden pending a report review only for the creator.
export const getFeed = cache(async (includeHidden = false): Promise<Post[]> => {
  return sql<Post[]>`
    select p.id, p.caption, p.visibility, p.pinned, p.hidden, p.created_at,
      coalesce(json_agg(json_build_object('id', m.id, 'width', m.width, 'height', m.height) order by m.position)
        filter (where m.id is not null), '[]') as media
    from posts p left join media m on m.post_id = p.id
    where ${includeHidden} or not p.hidden
    group by p.id
    order by p.pinned desc, p.created_at desc`;
});

export const getCounts = cache(async () => {
  const [row] = await sql<{ posts: number; photos: number; members: number }[]>`
    select (select count(*)::int from posts where not hidden) as posts,
           (select count(*)::int from media m join posts p on p.id = m.post_id where not p.hidden) as photos,
           (select count(distinct user_id)::int from subscriptions where access_expires_at > now()) as members`;
  return row;
});
