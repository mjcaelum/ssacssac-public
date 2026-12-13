// M-CM-01 불러오는 중 · 모임 게시글 상세(M-C-09). GroupPostView와 같은 자리: 상단 바(제목은 게시판 이름이라 비움) · 작성자 줄(36) · 글 세 줄 · 사진 3칸(104).
import { SkeletonBlock } from "@/components/ui/Skeleton";
import { groupPhotoH } from "@/components/user/CardGroupPost";
import { NavBar } from "@/components/user/NavBar";
import { pageShell } from "@/components/user/pageShell";

export default function GroupPostLoading() {
  return (
    <div className={pageShell.default}>
      <NavBar title="" />
      <main role="status" aria-label="불러오는 중" className="flex flex-col gap-3 px-gutter-card pt-2 pb-5">
        <div className="flex items-center gap-2.5">
          <SkeletonBlock className="size-9 shrink-0 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <SkeletonBlock className="h-4 w-24 rounded-sm" />
            <SkeletonBlock className="h-3 w-16 rounded-sm" />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <SkeletonBlock className="h-4 w-full rounded-sm" />
          <SkeletonBlock className="h-4 w-[85%] rounded-sm" />
          <SkeletonBlock className="h-4 w-[55%] rounded-sm" />
        </div>
        <div className="flex gap-2">
          {[0, 1, 2].map((i) => (
            <SkeletonBlock key={i} className={`${groupPhotoH(3)} min-w-0 flex-1 rounded-md`} />
          ))}
        </div>
      </main>
    </div>
  );
}
