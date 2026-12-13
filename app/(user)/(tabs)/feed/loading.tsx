// M-CM-01 불러오는 중 · 피드 (Figma 2482:24222). 필터 줄은 시즌에 따라 달라 그리지 않고 상단 바·격자 자리만 먼저 보인다.
import { SkeletonFeedGrid } from "@/components/ui/Skeleton";
import { Fab } from "@/components/user/Fab";
import { TopBarTab } from "@/components/user/TopBarTab";
import { FeedSearchAction } from "./FeedSearchAction";

export default function FeedLoading() {
  return (
    <main className="flex-1 bg-bg-default">
      <TopBarTab title="피드" action={<FeedSearchAction />} />
      {/* 92 = 필터 줄 자리(예전 86 + 필터 탭 글자 줄 높이 26→28 + 위 여백 4→8) */}
      <div className="px-gutter-card pt-[92px]">
        <SkeletonFeedGrid />
      </div>
      <Fab />
    </main>
  );
}
