// M-CM-01 불러오는 중 · 싹싹레터(M-HM-05). page.tsx·LetterTabs와 같은 자리: 상단 바 · 주차 칩 줄(0주~8주) · 알림장 공책(머리 + 줄 친 본문).
// 줄 목록 화면이 아니라 줄 스켈레톤 대신 실제 배치(칩 + 공책 틀)를 따른다. 공책 장식(손글씨·줄·도장)은 그리지 않고 뼈대만.
import { SkeletonBlock } from "@/components/ui/Skeleton";
import { NavBar } from "@/components/user/NavBar";
import { pageShell } from "@/components/user/pageShell";
import { SEASON_WEEKS } from "@/lib/domain/constants";

export default function LetterLoading() {
  return (
    <div className={pageShell.default}>
      <NavBar title="싹싹레터" />
      <main role="status" aria-label="불러오는 중">
        <div className="flex gap-2 overflow-hidden px-gutter pt-1 pb-5">
          {Array.from({ length: SEASON_WEEKS + 1 }, (_, i) => (
            <SkeletonBlock key={i} className="h-9 w-[60px] shrink-0 rounded-full" />
          ))}
        </div>
        <div className="px-gutter-card pb-10">
          {/* 공책 틀: 머리(알림장 · N주차) 줄과 본문 줄(줄 높이 32) */}
          <div className="overflow-hidden rounded-card border border-border-default">
            <div className="flex items-end justify-between py-3 pr-4 pl-12">
              <SkeletonBlock className="h-8 w-[72px] rounded-sm" />
              <SkeletonBlock className="h-5 w-[140px] rounded-sm" />
            </div>
            <div className="flex flex-col gap-4 pt-2 pr-4 pb-8 pl-12">
              <SkeletonBlock className="h-4 w-[85%] rounded-sm" />
              <SkeletonBlock className="mt-8 h-5 w-[55%] rounded-sm" />
              <SkeletonBlock className="h-4 w-full rounded-sm" />
              <SkeletonBlock className="h-4 w-[90%] rounded-sm" />
              <SkeletonBlock className="h-4 w-[70%] rounded-sm" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
