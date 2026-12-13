// M-CM-01 불러오는 중 · 식물 상세(M-MG-02). page.tsx와 같은 자리: 회색 바탕 · Card/Plant Hero(사진 200 + 이름 줄) · 물 주기 카드(요일 7칸 · 다음 물 줄 날 · 버튼) · 이 식물의 기록(3칸).
// 싹싹레터 카드·기온 안내는 식물마다 달라 그리지 않는다. 하위 edit·photo·posts는 각 폴더의 loading.tsx가 기본 동그라미를 다시 내보낸다.
import { SkeletonBlock } from "@/components/ui/Skeleton";
import { NavBar } from "@/components/user/NavBar";
import { plantPhotoH, wateringDaySize } from "@/components/user/sizes";
import { pageShell } from "@/components/user/pageShell";

export default function PlantLoading() {
  return (
    <div className={pageShell.subtle}>
      <NavBar title="" subtle />
      <main role="status" aria-label="불러오는 중" className="flex flex-col gap-3 px-gutter-card pt-1 pb-[max(24px,env(safe-area-inset-bottom))]">
        <section className="overflow-hidden rounded-card bg-bg-default">
          <SkeletonBlock className={`${plantPhotoH} rounded-card`} />
          <div className="flex items-center gap-2 p-5">
            <SkeletonBlock className="h-7 w-24 rounded-sm" />
            <SkeletonBlock className="ml-auto h-4 w-20 rounded-sm" />
          </div>
        </section>

        <section className="flex flex-col gap-4 rounded-card bg-bg-default p-5">
          <h2 className="text-title-3 text-text-primary">물 주기</h2>
          <div className="grid grid-cols-7">
            {Array.from({ length: 7 }, (_, i) => (
              <div key={i} className="flex flex-col items-center gap-2">
                <SkeletonBlock className="my-[3px] h-3 w-4 rounded-sm" />
                <SkeletonBlock className={`${wateringDaySize} rounded-full`} />
              </div>
            ))}
          </div>
          <SkeletonBlock className="h-[68px] rounded-thumb" />
          <SkeletonBlock className="h-11 rounded-md" />
        </section>

        <section className="flex flex-col gap-3.5 rounded-card bg-bg-default p-5">
          <h2 className="text-title-3 text-text-primary">이 식물의 기록</h2>
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => (
              <SkeletonBlock key={i} className="h-24 rounded-thumb" />
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
