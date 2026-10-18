import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getAccess, getUser } from "@/lib/auth";
import { getFeed } from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { AgeGate } from "@/components/age-gate";
import { PostCard } from "@/components/post-card";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";

export default async function PostPage({ params }: PageProps<"/p/[id]">) {
  const { id } = await params;
  const s = await getSettings();
  if (!s) redirect("/setup");
  const creator = (await getUser())?.role === "creator";
  const [feed, access, ageOk] = await Promise.all([getFeed(creator), getAccess(), cookies().then((c) => c.get("age_ok")?.value === "1")]);
  const post = feed.find((p) => p.id === id);
  if (!post) notFound();
  return (
    <>
      {!ageOk && <AgeGate name={s.site_name} />}
      <SiteHeader s={s} />
      <main className="mx-auto max-w-3xl px-4 pt-8" inert={!ageOk}>
        <Link href="/" className="link text-sm">
          ← All posts
        </Link>
        <div className="mt-4">
          <PostCard post={post} tier={access} all />
        </div>
      </main>
      <SiteFooter s={s} />
    </>
  );
}
