"use client";
// 쪽 넘김 목록 공통(소모임 목록, 모임 게시글): 서버가 준 첫 쪽에서 시작해, 아래 표시줄이 보이면 다음 쪽을 부른다.
// 부르는 중에는 다시 부르지 않고, 같은 id는 한 번만 넣는다. 실패하면 status "error"(다시 시도는 retry).
// 첫 쪽이 바뀌면(게시판 칩 등) 쓰는 곳이 key를 바꿔 새로 시작한다.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Page } from "@/types/contracts";

// 무한 스크롤: 끝에서 이만큼 남으면 다음 쪽을 부른다(FeedGrid도 쓴다)
export const PREFETCH_MARGIN = "600px 0px";

export function useMorePages<T extends { id: string }>(initial: Page<T>, load: (cursor: string) => Promise<Page<T>>) {
  const [items, setItems] = useState(initial.items);
  const [cursor, setCursor] = useState(initial.nextCursor);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const busy = useRef(false);
  const sentinel = useRef<HTMLDivElement>(null);

  const more = useCallback(async () => {
    if (busy.current || cursor === null) return;
    busy.current = true;
    setStatus("loading");
    try {
      const page = await load(cursor);
      setItems((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...page.items.filter((p) => !seen.has(p.id))];
      });
      setCursor(page.nextCursor);
      setStatus("idle");
    } catch {
      setStatus("error");
    } finally {
      busy.current = false;
    }
  }, [cursor, load]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || cursor === null || status !== "idle") return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && more(), { rootMargin: PREFETCH_MARGIN });
    io.observe(el);
    return () => io.disconnect();
  }, [more, cursor, status]);

  // setStatus("idle"): 표시줄 감시를 다시 켠다(멤버·이웃 목록의 "다시 불러오기"는 바로 부르지 않고 이렇게 한다)
  return { items, setItems, done: cursor === null, status, setStatus, retry: more, sentinel };
}
