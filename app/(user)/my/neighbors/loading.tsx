// M-CM-01 불러오는 중 · 내 이웃(M-MY-05). page.tsx와 같은 자리: 상단 바 · 이웃 줄(72, 프로필 48 + 두 줄).
import { SkeletonListRows } from "@/components/ui/Skeleton";
import { NavBar } from "@/components/user/NavBar";
import { pageShell } from "@/components/user/pageShell";

export default function NeighborsLoading() {
  return (
    <div className={pageShell.default}>
      <NavBar title="내 이웃" backHref="/my" />
      <main role="status" aria-label="불러오는 중" className="pr-3 pl-gutter">
        <SkeletonListRows count={8} thumbClassName="size-12 rounded-full" />
      </main>
    </div>
  );
}
