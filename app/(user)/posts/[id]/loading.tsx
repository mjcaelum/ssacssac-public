// M-CM-01 불러오는 중 · 기록 상세(M-FD-02). PostView와 같은 자리: 상단 바 · 작성자 줄(40) · 정사각 사진 · 글 세 줄.
// 하위 edit는 edit/loading.tsx가 기본 동그라미를 다시 내보낸다.
import { SkeletonBlock } from "@/components/ui/Skeleton";
import { NavBar } from "@/components/user/NavBar";
import { pageShell } from "@/components/user/pageShell";

export default function PostLoading() {
  return (
    <div className={pageShell.default}>
      <NavBar title="기록" />
      <main role="status" aria-label="불러오는 중" className="flex flex-col gap-3.5 pt-1 pb-4">
        <div className="flex items-center gap-2.5 px-gutter-card">
          <SkeletonBlock className="size-10 shrink-0 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <SkeletonBlock className="h-4 w-24 rounded-sm" />
            <SkeletonBlock className="h-3 w-40 rounded-sm" />
          </div>
        </div>
        <SkeletonBlock className="aspect-square w-full" />
        <div className="flex flex-col gap-2 px-gutter-card">
          <SkeletonBlock className="h-4 w-full rounded-sm" />
          <SkeletonBlock className="h-4 w-[85%] rounded-sm" />
          <SkeletonBlock className="h-4 w-[55%] rounded-sm" />
        </div>
      </main>
    </div>
  );
}
