// M-CM-01 불러오는 중 · 다른 사람 피드(M-FD-05). page.tsx와 같은 자리: 상단 바(제목은 닉네임이라 비움) · 프로필 줄(60) · "기록" · 사진만 2열.
// 탭 공용 스켈레톤 대신 이 화면 모양을 먼저 보인다.
import { SkeletonBlock, SkeletonFeedGrid } from "@/components/ui/Skeleton";
import { NavBar } from "@/components/user/NavBar";

export default function UserFeedLoading() {
  return (
    <main className="flex-1 bg-bg-default">
      <NavBar title="" />
      <section aria-hidden className="flex items-center gap-3.5 px-gutter pt-2 pb-6">
        <SkeletonBlock className="size-[60px] shrink-0 rounded-full" />
        <div className="flex flex-1 flex-col gap-2">
          <SkeletonBlock className="h-6 w-28 rounded-sm" />
          <SkeletonBlock className="h-3 w-20 rounded-sm" />
        </div>
      </section>
      <h2 className="px-gutter pb-2.5 text-title-3 text-text-primary">기록</h2>
      <div className="px-gutter-card pb-24">
        <SkeletonFeedGrid author={false} />
      </div>
    </main>
  );
}
