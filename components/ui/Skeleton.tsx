// M-CM-01 불러오는 중 (Figma 2482:24222): 회색 도형 스켈레톤 + 빛 줄기(.skeleton, globals.css. 시안에는 움직임이 없고 mj 요청 2026-11-30).
// SkeletonFeedGrid: 2열 기록 카드 자리. 실제 카드(FeedPostCard)의 비율·간격 상수를 그대로 쓴다: 사진 → 작성자 줄(프로필 · 닉네임 · 응원 수). SkeletonBlock: 그 밖의 화면에서 쓰는 도형 하나.
import { feedCardAspect, feedGridClass } from "@/components/user/FeedPostCard";

export function SkeletonBlock({ className }: { className: string }) {
  return <span aria-hidden className={`skeleton block ${className}`} />;
}

// author=false: 사진만(다른 사람 피드 M-FD-05, MY). card="my"는 Card/My Post 비율·간격
export function SkeletonFeedGrid({ count = 6, author = true, card = "feed" }: { count?: number; author?: boolean; card?: "feed" | "my" }) {
  return (
    <div role="status" aria-label="불러오는 중" className={feedGridClass[card]}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex flex-col gap-2">
          <SkeletonBlock className={`w-full rounded-card ${feedCardAspect[card]}`} />
          {author && (
            <div className="flex items-center gap-1.5">
              <SkeletonBlock className="size-5 shrink-0 rounded-full" />
              <SkeletonBlock className="h-3 w-[72px] rounded-full" />
              <SkeletonBlock className="ml-auto h-3 w-7 rounded-full" />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// 줄 목록 자리(알림·환경활동·내 이웃): 왼쪽 아이콘/썸네일 + 두 줄. 줄 높이는 py-3 + 썸네일(48이면 72). 여백은 쓰는 곳이 준다.
export function SkeletonListRows({ count = 6, thumbClassName = "size-12 rounded-md" }: { count?: number; thumbClassName?: string }) {
  return (
    <div>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex items-center gap-3 py-3">
          <SkeletonBlock className={`shrink-0 ${thumbClassName}`} />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <SkeletonBlock className="h-4 w-[65%] rounded-sm" />
            <SkeletonBlock className="h-3 w-[40%] rounded-sm" />
          </div>
        </div>
      ))}
    </div>
  );
}
