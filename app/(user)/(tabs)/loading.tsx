// M-CM-01 불러오는 중 (v1.6 공통 스켈레톤). 탭을 누르면 서버 응답을 기다리지 않고 바로 이 자리를 보인다.
// 피드는 feed/loading.tsx(시안 2482:24222 그대로). 나머지 탭은 시안이 없어 제목·카드 자리만 같은 회색 도형으로 그린다.
import { SkeletonBlock } from "@/components/ui/Skeleton";

export default function TabsLoading() {
  return (
    <main role="status" aria-label="불러오는 중" className="flex-1 bg-bg-default">
      <div className="box-content flex h-(--topbar-h) items-center px-gutter pt-[env(safe-area-inset-top)]">
        <SkeletonBlock className="h-7 w-20 rounded-sm" />
      </div>
      <div className="flex flex-col gap-3 px-gutter-card pt-2">
        <SkeletonBlock className="h-[200px] rounded-card" />
        <SkeletonBlock className="h-[106px] rounded-card" />
        <SkeletonBlock className="h-[106px] rounded-card" />
      </div>
    </main>
  );
}
