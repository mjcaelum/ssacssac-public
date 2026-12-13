// M-CM-01 불러오는 중 · 환경활동(M-C-03). page.tsx와 같은 자리: 상단 바 · 밑줄 탭 줄(48) · 활동 줄(이미지 52 + 두 줄).
// 탭 글자는 고정이라 그대로 두고, 어느 칸을 골랐는지는 주소에 따라 달라 밑줄을 그리지 않는다.
import { SkeletonListRows } from "@/components/ui/Skeleton";
import { NavBar } from "@/components/user/NavBar";
import { activityThumbSize } from "@/components/user/sizes";
import { pageShell } from "@/components/user/pageShell";

export default function ActivitiesLoading() {
  return (
    <div className={pageShell.default}>
      <NavBar title="환경활동" />
      <div aria-hidden className="flex px-gutter-card">
        {["진행 중", "마감"].map((t) => (
          <span key={t} className="flex h-12 flex-1 flex-col items-center justify-end gap-2.5 pt-3 text-body-1-medium text-text-tertiary">
            {t}
            <span className="h-0.5 w-full" />
          </span>
        ))}
      </div>
      <main role="status" aria-label="불러오는 중" className="px-gutter-card pt-3">
        <SkeletonListRows thumbClassName={`${activityThumbSize} rounded-lg`} />
      </main>
    </div>
  );
}
