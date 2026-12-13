// M-MG-01 관리 홈 (피드백 반영 v1.8 2733:43111. 빈 상태는 시안이 없어 예전 2100:14229에 제목 크기만 맞춤).
// 맨 위 "오늘의 돌봄"(CARE 2026-12-09, 시안 6059:14189: 씨앗 박사 말풍선 + 가로 카드, TodayCare) + "내 식물 N" 2열 타일. 정렬은 서버(getManageList)가 한다.
// 시안의 "물 줄 순 ⌄" 정렬 드롭다운은 다른 정렬이 정해지지 않아 그리지 않는다(notes).
import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import { PlantTile } from "@/components/user/PlantTile";
import { SeedDoctor } from "@/components/user/SeedDoctor";
import { TodayCare } from "@/components/user/TodayCare";
import { TopBarTab } from "@/components/user/TopBarTab";
import { todaySeoul } from "@/lib/domain/dates";
import { getManageList } from "@/lib/server/queries/manage";
import { AddPlantLink } from "./AddPlantLink";

function SectionTitle({ title, count }: { title: string; count: number }) {
  return (
    <h2 className="flex gap-1.5 px-1 text-title-2">
      <span className="text-text-primary">{title}</span>
      <span className="text-text-brand">{count}</span>
    </h2>
  );
}

export default async function ManagePage() {
  const { plants, canAdd } = await getManageList();
  const today = todaySeoul();
  return (
    <main className="flex flex-1 flex-col bg-bg-subtle">
      <TopBarTab title="관리" action={<AddPlantLink canAdd={canAdd} coach={plants.length > 0} />} />
      {plants.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-14 pt-1 pb-[120px] text-center">
          <SeedDoctor situation="empty" height={140} alt="" />
          <h2 className="text-title-2 text-text-primary">아직 등록한 식물이 없어요</h2>
          <p className="text-body-2-regular text-text-secondary">
            키우는 식물을 등록하면
            <br />
            물 줄 날을 알려 드려요.
          </p>
          <Link href="/plants/new" data-coach="registerPlant" className={`mt-2 flex w-40 ${buttonClass("primary", "m")}`}>
            식물 등록하기
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-6 px-gutter-card pt-2 pb-[120px]">
          <TodayCare plants={plants} today={today} />
          <section className="flex flex-col gap-3">
            <SectionTitle title="내 식물" count={plants.length} />
            <ul className="grid grid-cols-2 gap-2.5">
              {plants.map((plant) => (
                <PlantTile key={plant.id} plant={plant} today={today} />
              ))}
            </ul>
          </section>
        </div>
      )}
    </main>
  );
}
