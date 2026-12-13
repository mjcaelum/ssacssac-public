"use client";
// M-FD-01 피드 탭 화면: 제목·검색(→ M-FD-03), 필터 탭(전체 / 인기 / 시즌 N / 시즌 N-1 / …), 종류 버튼·정렬(전체), 주차 칩·정렬(씨앗의 숲), 2열 격자.
// 필터를 바꾸면 URL만 바꾸고(history.replaceState) 격자를 비운 뒤 그 조건의 첫 쪽부터 다시 읽는다.
import { useEffect, useRef, useState, type TouchEvent } from "react";
import { Chip } from "@/components/ui/Chip";
import { DropdownSort } from "@/components/ui/DropdownSort";
import { FeedFilterTab } from "@/components/ui/FeedFilterTab";
import { FilterPlantType } from "@/components/ui/FilterPlantType";
import { Sheet } from "@/components/ui/Sheet";
import { SheetOptionRow } from "@/components/ui/SheetOptionRow";
import { Fab } from "@/components/user/Fab";
import { FeedGrid } from "@/components/user/FeedGrid";
import { seasonName } from "@/components/user/postText";
import { TopBarTab } from "@/components/user/TopBarTab";
import type { FeedHeader, FeedSort, Page, PostThumb } from "@/types/contracts";
import { FeedSearchAction } from "./FeedSearchAction";
import { toQuery, toSearch, type FeedState } from "./feedState";
import { SpeciesFilterSheet } from "./SpeciesFilterSheet";

const PULL_MAX = 80;
const PULL_READY = 56; // 이만큼 당기고 놓으면 새로 고친다
const SORT_LABEL: Record<FeedSort, string> = { latest: "최신순", popular: "인기순" };

type Props = { header: FeedHeader; initialState: FeedState; initial: Page<PostThumb> };

export function FeedView({ header, initialState, initial }: Props) {
  const [state, setState] = useState(initialState);
  const [sheet, setSheet] = useState<"sort" | "species" | null>(null);
  const season = header.seasonFilters.find((s) => s.seasonNumber === state.season);
  // 고른 시즌 탭이 화면 밖이면 보이게 스크롤한다(처음 그릴 때 포함)
  const tabs = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // scrollIntoView는 쓰지 않는다: 창까지 세로로 끌어올려서, 게시물에서 돌아와 FeedGrid가 되살린 스크롤 위치를 맨 위로 되돌렸다
    const row = tabs.current;
    const tab = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!row || !tab) return;
    const r = row.getBoundingClientRect();
    const t = tab.getBoundingClientRect();
    if (t.left < r.left) row.scrollLeft += t.left - r.left;
    else if (t.right > r.right) row.scrollLeft += t.right - r.right;
  }, [state.filter, state.season]);
  const query = toQuery(state);
  const key = JSON.stringify(query);
  const firstKey = useState(key)[0];
  // 맨 위에서 아래로 당기면 지금 필터의 첫 쪽부터 다시 읽는다(mj 요청 2026-11-30). 브라우저 자체 당겨서 새로 고침은 globals.css가 끈다
  const [round, setRound] = useState(0);
  const [pull, setPull] = useState(0);
  const pullFrom = useRef<number | null>(null);
  const onTouchStart = (e: TouchEvent) => {
    pullFrom.current = window.scrollY <= 0 && !sheet ? e.touches[0].clientY : null;
  };
  const onTouchMove = (e: TouchEvent) => {
    if (pullFrom.current !== null) setPull(Math.max(0, Math.min(PULL_MAX, (e.touches[0].clientY - pullFrom.current) / 2)));
  };
  const onTouchEnd = () => {
    if (pull >= PULL_READY) setRound(round + 1);
    setPull(0);
    pullFrom.current = null;
  };

  const change = (patch: Partial<FeedState>) => {
    const next = { ...state, ...patch };
    setState(next);
    setSheet(null);
    window.history.replaceState(null, "", `/feed${toSearch(next)}`);
  };

  const sortButton = (
    <DropdownSort onClick={() => setSheet("sort")} aria-label={`정렬: ${SORT_LABEL[state.sort]}`}>
      {SORT_LABEL[state.sort]}
    </DropdownSort>
  );

  return (
    <main data-pull-refresh onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} onTouchCancel={onTouchEnd} className="flex-1 bg-bg-default">
      <TopBarTab title="피드" action={<FeedSearchAction />} />
      {/* pt-2: 상단 바 아래 8 — 관리 탭의 "내 식물" 제목과 같은 높이에 필터 탭이 온다(관리 page.tsx의 pt-2와 같이 바꾼다) */}
      <div className="flex flex-col gap-[9px] px-gutter pt-2 pb-2">
        <div
          ref={tabs}
          role="group"
          aria-label="필터"
          className="-mx-gutter flex items-baseline gap-4 overflow-x-auto px-gutter [scrollbar-width:none]"
        >
          <FeedFilterTab className="shrink-0" selected={state.filter === "all"} onClick={() => change({ filter: "all" })}>
            전체
          </FeedFilterTab>
          <FeedFilterTab className="shrink-0" selected={state.filter === "popular"} onClick={() => change({ filter: "popular" })}>
            인기
          </FeedFilterTab>
          {header.seasonFilters.map((s) => (
            <FeedFilterTab
              key={s.seasonNumber}
              className="shrink-0"
              selected={state.filter === "season" && state.season === s.seasonNumber}
              onClick={() => change({ filter: "season", season: s.seasonNumber, week: s.currentWeek })}
            >
              {seasonName(s.seasonNumber)}
            </FeedFilterTab>
          ))}
        </div>
        {state.filter !== "season" && (
          // 인기 필터도 식물 종류 필터는 남기고 정렬만 숨긴다(02-contracts M-FD-01, 결정 2026-11-29)
          <div className="flex items-center justify-between">
            <FilterPlantType label={state.species} onClick={() => setSheet("species")} />
            {state.filter === "all" && sortButton}
          </div>
        )}
        {state.filter === "season" && season && (
          <>
            <div
              role="group"
              aria-label="주차"
              className="-mx-gutter -mb-[5px] flex gap-1 overflow-x-auto px-gutter pt-0 pb-1 [scrollbar-width:none]"
            >
              {Array.from({ length: season.currentWeek }, (_, i) => season.currentWeek - i).map((w) => (
                <Chip key={w} selected={state.week === w} onClick={() => change({ week: w })}>
                  {w}주차
                </Chip>
              ))}
            </div>
            <div className="flex justify-end">{sortButton}</div>
          </>
        )}
      </div>
      <div
        aria-hidden
        style={{ height: pull }}
        className={`flex items-center justify-center overflow-hidden text-caption-1-regular text-text-tertiary ${pull ? "" : "transition-[height] duration-200"}`}
      >
        {pull >= PULL_READY ? "놓으면 새로 고쳐요" : "당겨서 새로 고침"}
      </div>
      <div className="px-gutter-card pt-2 pb-24">
        <FeedGrid
          key={`${key}:${round}`}
          source={{ kind: "feed", q: query }}
          cacheKey={key}
          coachSkipAuthor={header.viewerId}
          initial={key === firstKey && round === 0 ? initial : null}
          emptyText={state.filter === "season" ? "이 주차에 올라온 기록이 아직 없어요" : "아직 올라온 기록이 없어요"}
        />
      </div>

      <Sheet open={sheet === "sort"} onClose={() => setSheet(null)} title="정렬">
        <div className="pb-4">
          {(["latest", "popular"] as const).map((s) => (
            <SheetOptionRow key={s} selected={state.sort === s} onClick={() => change({ sort: s })}>
              {SORT_LABEL[s]}
            </SheetOptionRow>
          ))}
        </div>
      </Sheet>
      <SpeciesFilterSheet
        open={sheet === "species"}
        selected={state.species}
        onClose={() => setSheet(null)}
        onPick={(species) => change({ species })}
      />
      <Fab />
    </main>
  );
}
