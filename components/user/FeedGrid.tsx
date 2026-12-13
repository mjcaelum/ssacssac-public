"use client";
// 2열 게시물 격자 + 무한 스크롤(M-FD-01 피드 탭, M-FD-05 다른 사람 피드, M-MY-01 MY, M-FD-03 검색). 20개씩, 끝나면 "모두 봤어요".
// 아래 표시줄이 보이면 다음 쪽을 부른다(IntersectionObserver). 부르는 중에는 다시 부르지 않는다.
// 뒤로 가기로 돌아오면 읽어 둔 쪽들과 스크롤 위치를 되살린다(같은 탭 안 기억, 새로 들어오면 서버 첫 쪽부터).
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { FeedPostCard, feedGridClass } from "@/components/user/FeedPostCard";
import { SkeletonFeedGrid } from "@/components/ui/Skeleton";
import { LoadingMore, LoadMoreFooter } from "@/components/user/LoadMoreFooter";
import { PREFETCH_MARGIN } from "@/components/user/useMorePages";
import { getFeed, getMyPage, getUserFeed, searchPosts } from "@/lib/server/actions/feed";
import type { FeedQuery, Page, PostThumb } from "@/types/contracts";

type FeedSource =
  | { kind: "feed"; q: FeedQuery }
  | { kind: "user"; userId: string }
  | { kind: "my" }
  | { kind: "search"; q: string };

type Saved = { items: PostThumb[]; nextCursor: string | null; y: number };
const saved = new Map<string, Saved>();
// 지금 이동이 뒤로·앞으로 가기인지. 시간으로 재지 않는다: 게시물 상세가 router.refresh()로 라우터 캐시를 비워서
// 돌아올 때 서버를 다시 읽는데, 그게 느리면 격자가 한참 뒤에 그려진다(예전 3초 제한을 넘기면 맨 위로 갔다).
// 누르면(화면 안 뒤로 버튼 포함) 끄고, 뒤로·앞으로 이동이 일어나면 켠다. 순서는 늘 누름 → 이동 → 격자 그리기다.
let popped = false;
if (typeof window !== "undefined") {
  // Next 라우터가 popstate에서 먼저 다시 그려 버리므로, 앞뒤 이동은 그보다 먼저 오는 Navigation API로 알아챈다(없는 브라우저는 popstate)
  const nav = (window as { navigation?: EventTarget }).navigation;
  // traverse일 때 켜기만 한다: 돌아온 직후 라우터가 부르는 history.replaceState도 navigate(replace)로 오므로 여기서 끄면 안 된다
  nav?.addEventListener("navigate", (e) => {
    if ((e as Event & { navigationType?: string }).navigationType === "traverse") popped = true;
  });
  window.addEventListener("popstate", () => (popped = true));
  window.addEventListener("click", () => (popped = false), true);
}

const load = async (source: FeedSource, cursor?: string): Promise<Page<PostThumb>> => {
  switch (source.kind) {
    case "feed":
      return getFeed(source.q, cursor);
    case "user":
      return (await getUserFeed(source.userId, cursor)).posts;
    case "my":
      return (await getMyPage(cursor)).posts;
    case "search":
      return searchPosts(source.q, cursor);
  }
};

// card "my" = Card/My Post(MY: 사진만, 나만 보기 배지)
type Props = {
  source: FeedSource;
  cacheKey: string;
  initial: Page<PostThumb> | null;
  showAuthor?: boolean;
  card?: "feed" | "my";
  emptyText: string;
  coachSkipAuthor?: string; // 피드 탭: 이 사람(나) 글이 아닌 첫 카드를 첫 미션 코치마크 4 대상으로
};

export function FeedGrid({ source, cacheKey, initial, showAuthor = true, card = "feed", emptyText, coachSkipAuthor }: Props) {
  const [restored] = useState(() => (popped ? saved.get(cacheKey) : undefined));
  const [items, setItems] = useState<PostThumb[]>(restored?.items ?? initial?.items ?? []);
  const [nextCursor, setNextCursor] = useState<string | null | undefined>(
    restored ? restored.nextCursor : initial ? initial.nextCursor : undefined, // undefined = 첫 쪽을 아직 안 읽음
  );
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const busy = useRef(false);
  const sentinel = useRef<HTMLDivElement>(null);

  const more = useCallback(async () => {
    if (busy.current || nextCursor === null) return;
    busy.current = true;
    setStatus("loading");
    try {
      const page = await load(source, nextCursor);
      setItems((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...page.items.filter((p) => !seen.has(p.id))];
      });
      setNextCursor(page.nextCursor);
      setStatus("idle");
    } catch {
      setStatus("error");
    } finally {
      busy.current = false;
    }
  }, [source, nextCursor]);

  // 표시줄이 보이면 다음 쪽. 쪽이 늘 때마다 다시 관찰해, 읽은 뒤에도 표시줄이 보이면 한 번 더 부른다
  useEffect(() => {
    const el = sentinel.current;
    if (!el || nextCursor === null || status !== "idle") return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && more(), { rootMargin: PREFETCH_MARGIN });
    io.observe(el);
    return () => io.disconnect();
  }, [more, nextCursor, status]);

  // 뒤로 가기 대비: 읽어 둔 쪽과 스크롤 위치를 기억
  useEffect(() => {
    // 다른 화면으로 넘어가는 순간(주소가 이미 바뀜)의 스크롤은 적지 않는다: 격자가 사라져 문서가 짧아지거나
    // 라우터가 맨 위로 올리면서 나는 scroll 이벤트가 이 리스너를 떼기 전에 오면 위치가 0으로 덮였다
    const path = window.location.pathname;
    const save = () => {
      if (window.location.pathname === path) saved.set(cacheKey, { items, nextCursor: nextCursor ?? null, y: window.scrollY });
    };
    save();
    window.addEventListener("scroll", save, { passive: true });
    return () => window.removeEventListener("scroll", save);
  }, [cacheKey, items, nextCursor]);

  useLayoutEffect(() => {
    if (restored) window.scrollTo(0, restored.y);
  }, [restored]);

  const done = nextCursor === null;
  const first = nextCursor === undefined && items.length === 0 && status !== "error"; // 필터를 바꿔 첫 쪽을 기다리는 중
  const coachId = coachSkipAuthor && items.find((p) => p.author.id !== coachSkipAuthor)?.id;
  return (
    <>
      {first && <SkeletonFeedGrid author={showAuthor} card={card} />}
      {items.length > 0 && (
        <ul className={feedGridClass[card]}>
          {items.map((post) => (
            <FeedPostCard key={post.id} post={post} showAuthor={showAuthor} variant={card} coach={post.id === coachId} />
          ))}
        </ul>
      )}
      <LoadMoreFooter variant="underline" sentinel={sentinel} error={status === "error"} onRetry={() => setStatus("idle")}>
        {first ? null : !done ? <LoadingMore /> : items.length === 0 ? <span className="py-10 text-label-regular">{emptyText}</span> : "모두 봤어요"}
      </LoadMoreFooter>
    </>
  );
}
