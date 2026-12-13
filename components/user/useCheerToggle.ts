"use client";
// 응원 켜고 끄기(기록 상세 PostView, 모임 글 상세 GroupPostView 공용). 바로 화면에 반영하고 실패하면 되돌린 뒤 onError.
// 처리 중에는 다시 보내지 않는다. blocked가 true면(모임 비회원 등) 아무것도 하지 않는다(안내는 blocked 안에서).
import { useRef, useState } from "react";
import type { Result } from "@/types/contracts";

type Cheer = { on: boolean; count: number };
type CheerResult<D> = Result<{ cheered: boolean; cheerCount: number } & D>;

export function useCheerToggle<D extends object = object>(
  initial: Cheer,
  toggle: () => Promise<CheerResult<D>>,
  opts: { onError: (message: string) => void; onDone?: (r: Extract<CheerResult<D>, { ok: true }>) => void; blocked?: () => boolean },
) {
  const [cheer, setCheer] = useState(initial);
  const cheering = useRef(false);

  const onCheer = async () => {
    if (cheering.current) return;
    if (opts.blocked?.()) return;
    cheering.current = true;
    const before = cheer;
    setCheer({ on: !before.on, count: Math.max(0, before.count + (before.on ? -1 : 1)) });
    const r = await toggle().catch(() => null);
    if (r?.ok) {
      setCheer({ on: r.cheered, count: r.cheerCount });
      opts.onDone?.(r as Extract<CheerResult<D>, { ok: true }>);
    } else {
      setCheer(before);
      opts.onError(r?.message ?? "응원하지 못했어요");
    }
    cheering.current = false;
  };

  return { cheer, setCheer, onCheer };
}
