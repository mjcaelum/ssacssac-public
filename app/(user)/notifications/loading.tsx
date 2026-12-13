// M-CM-01 불러오는 중 · 알림(M-HM-06). NotificationList와 같은 자리: 상단 바 · 줄(아이콘 칸 48 + 두 줄).
import { SkeletonBlock, SkeletonListRows } from "@/components/ui/Skeleton";
import { NavBar } from "@/components/user/NavBar";
import { pageShell } from "@/components/user/pageShell";

export default function NotificationsLoading() {
  return (
    <div className={pageShell.default}>
      <NavBar title="알림" />
      <main role="status" aria-label="불러오는 중" className="flex flex-col gap-1 px-gutter pt-2">
        <SkeletonBlock className="my-0.5 h-4 w-10 rounded-sm" />
        <SkeletonListRows count={8} />
      </main>
    </div>
  );
}
