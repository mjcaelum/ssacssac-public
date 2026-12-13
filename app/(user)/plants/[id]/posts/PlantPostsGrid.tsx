"use client";
// M-MG-04 격자: 월 구분 3열(날짜 칩, 나만 보기 자물쇠), 30개씩 무한 스크롤(getPlantPosts).
import Link from "next/link";
import { useCallback } from "react";
import { IconLock } from "@/components/icons";
import { monthDot } from "@/components/user/format";
import { LoadingMore, LoadMoreFooter } from "@/components/user/LoadMoreFooter";
import { useMorePages } from "@/components/user/useMorePages";
import { getPlantPosts } from "@/lib/server/actions/plants";
import type { Page, PlantPost } from "@/types/contracts";

function byMonth(posts: PlantPost[]) {
  const groups: { month: string; posts: PlantPost[] }[] = [];
  for (const post of posts) {
    const month = post.date.slice(0, 7);
    if (groups.at(-1)?.month !== month) groups.push({ month, posts: [] });
    groups.at(-1)!.posts.push(post);
  }
  return groups;
}

export function PlantPostsGrid({ plantId, initial }: { plantId: string; initial: Page<PlantPost> }) {
  const load = useCallback(async (cursor: string) => (await getPlantPosts(plantId, cursor)).posts, [plantId]);
  const { items, done, status, retry, sentinel } = useMorePages(initial, load);

  if (items.length === 0) return <p className="py-24 text-center text-label-regular text-text-tertiary">아직 이 식물로 올린 기록이 없어요</p>;
  return (
    <>
      {byMonth(items).map((g) => (
        <section key={g.month} aria-label={`${+g.month.slice(0, 4)}년 ${+g.month.slice(5)}월`} className="flex flex-col gap-2.5">
          <h2 className="text-body-2-bold text-text-primary">
            {+g.month.slice(0, 4)}년 {+g.month.slice(5)}월
          </h2>
          <ul className="grid grid-cols-3 gap-1.5">
            {g.posts.map((post) => (
              <li key={post.id}>
                <Link href={`/posts/${post.id}`} className="relative block aspect-square overflow-hidden rounded-thumb bg-bg-placeholder">
                  {/* eslint-disable-next-line @next/next/no-img-element -- Storage 원격 사진 */}
                  <img src={post.photoUrl} alt={post.bodyPreview || `${monthDot(post.date)} 기록`} className="size-full object-cover" />
                  <span className="absolute bottom-2 left-2 rounded-sm bg-text-primary px-1.5 lift-py-0.5 text-caption-3-bold text-text-on-brand">
                    {monthDot(post.date)}
                  </span>
                  {post.isPrivate && (
                    <span className="absolute top-2 right-2 rounded-full bg-text-primary/60 p-1 text-text-on-brand">
                      <IconLock className="size-3" />
                      <span className="sr-only">나만 보기</span>
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {!done && (
        <LoadMoreFooter variant="plain" sentinel={sentinel} error={status === "error"} onRetry={retry}>
          <LoadingMore />
        </LoadMoreFooter>
      )}
    </>
  );
}
