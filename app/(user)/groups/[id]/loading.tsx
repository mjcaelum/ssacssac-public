// M-CM-01 불러오는 중 · 소모임 화면(M-C-02). GroupView와 같은 자리: 회색 바탕 · 모임 머리(사진 200 + 이름·소개) · "모임 게시판" · 칩 줄 · 글 카드 3개.
// 바탕이 회색이라 흰 카드 안에 회색 도형, 칩은 실제 화면처럼 흰색. "함께 해요"는 모임마다 달라 그리지 않는다.
// 하위 manage·write·info는 각 폴더의 loading.tsx가 기본 동그라미를 다시 내보낸다(posts/[postId]는 자기 스켈레톤).
import { SkeletonBlock } from "@/components/ui/Skeleton";
import { groupHeroPhotoH } from "@/components/user/CardGroupHero";
import { NavBar } from "@/components/user/NavBar";
import { pageShell } from "@/components/user/pageShell";

export default function GroupLoading() {
  return (
    <div className={pageShell.subtle}>
      <NavBar title="" subtle backHref="/groups" />
      <main role="status" aria-label="불러오는 중" className="flex flex-col gap-7 pt-1">
        <div className="px-gutter-card">
          <section className="flex flex-col overflow-clip rounded-card bg-bg-default">
            <SkeletonBlock className={`${groupHeroPhotoH} rounded-card`} />
            <div className="flex flex-col gap-3.5 p-5">
              <SkeletonBlock className="h-7 w-[50%] rounded-sm" />
              <SkeletonBlock className="h-4 w-[80%] rounded-sm" />
              <div className="flex justify-between border-t border-border-default pt-3.5">
                <SkeletonBlock className="h-4 w-10 rounded-sm" />
                <SkeletonBlock className="h-4 w-16 rounded-sm" />
              </div>
            </div>
          </section>
        </div>
        <section className="flex flex-col gap-3">
          <h2 className="px-gutter-card text-title-3 text-text-primary">모임 게시판</h2>
          <div className="flex gap-2 px-gutter-card">
            {[0, 1, 2].map((i) => (
              <span key={i} className="h-9 w-[60px] rounded-full bg-bg-default" />
            ))}
          </div>
          <div className="flex flex-col gap-3 px-gutter-card pb-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-col gap-3 rounded-card bg-bg-default p-4">
                <div className="flex items-center gap-2.5">
                  <SkeletonBlock className="size-9 shrink-0 rounded-full" />
                  <div className="flex flex-1 flex-col gap-2">
                    <SkeletonBlock className="h-4 w-24 rounded-sm" />
                    <SkeletonBlock className="h-3 w-14 rounded-sm" />
                  </div>
                </div>
                <SkeletonBlock className="h-4 w-full rounded-sm" />
                <SkeletonBlock className="h-4 w-[60%] rounded-sm" />
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
