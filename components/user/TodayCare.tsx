"use client";
// 관리 홈 맨 위 "오늘의 돌봄"(CARE, mj 결정 2026-12-09. 시안 기본 6059:14189, 일부 물 준 뒤 6059:14225, 다 챙긴 뒤 6059:14263).
// 씨앗 박사 말풍선(대사 = careDoctorLine) + "오늘의 돌봄 {완료}/{전체}" + Card/Today Care 가로 스크롤(폭 240, 간격 12, 스냅, 오른쪽은 화면 끝까지).
// 대상 = careToday(오늘 물 줄 날이거나 오늘 물 준 식물). 물 준 카드도 남는다. 대상이 없으면 박사 말풍선만.
// 카드 순서 = careOrder(씨앗 고정 → 오늘 대상이 된 날 → 등록일, E3 2026-12-09): 물을 줘도 손가락 아래 카드가 바뀌지 않는다.
// 물 주기는 낙관적으로 바로 바꾸고(진행도·대사·카드 모양 모두 같은 목록에서 나옴) 실패하면 useOptimistic이 되돌린다.
// 시안의 "이번 주 도장 N개"·"박사 도장"은 넣지 않는다(mj 결정).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useOptimistic, useState, useTransition } from "react";
import { Toast } from "@/components/ui/Toast";
import { notifyMissionDone } from "@/components/user/firstMission";
import { NameRow } from "@/components/user/PlantTile";
import { SeedDoctorSay } from "@/components/user/SeedDoctorBubble";
import { CARE_SITUATIONS, careSituation } from "@/components/user/seedDoctorPoses";
import { WaterButton } from "@/components/user/WaterButton";
import { afterWatering, careDoctorLine, careOrder, lastWateredLabel } from "@/lib/domain/care";
import { manageOrder } from "@/lib/domain/plants";
import { waterPlant } from "@/lib/server/actions/plants";
import type { ManagePlant } from "@/types/contracts";

/** plants = 관리 홈 식물 전체(다음 차례 식물을 전체에서 찾는다). today = 서울 날짜 */
export function TodayCare({ plants, today }: { plants: ManagePlant[]; today: string }) {
  // 다음 물 줄 날·isDue까지 서버가 다시 그릴 값과 같게 바꾼다. 안 그러면 서버 응답 전 잠깐 대사의 "다음 차례"가 틀린 식물로 나온다(QA CARE F13)
  const [view, markWatered] = useOptimistic(plants, (cur, id: string) => cur.map((p) => (p.id === id ? afterWatering(p, today) : p)));
  const [justWatered, setJustWatered] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const router = useRouter();
  const clearToast = useCallback(() => setToast(null), []);

  // 카드 순서는 careOrder(E3): 물을 줘도 카드가 제자리. 대사의 "다음 차례"는 서버와 같은 순서(manageOrder)로 고른다(E7)
  const targets = careOrder(view, today);
  const doneCount = targets.filter((p) => p.wateredToday).length;
  const line = careDoctorLine(manageOrder(view), today, justWatered);
  const situation = careSituation(view, today); // 그림도 낙관적 목록으로 고른다(실패하면 같이 되돌아감)

  const water = (plant: ManagePlant) => {
    setJustWatered(plant.id);
    startTransition(async () => {
      markWatered(plant.id);
      const result = await waterPlant(plant.id); // 성공하면 서버가 /manage를 다시 그려 준다
      if (!result.ok) {
        setToast(result.message);
        // 다른 창·기기에서 먼저 물 줬으면 실제로는 준 상태다. "오늘"로 되돌리지 말고 서버 값을 다시 읽는다(QA CARE F2)
        if (result.code === "ALREADY_WATERED_TODAY") router.refresh();
        else setJustWatered((id) => (id === plant.id ? null : id));
        return;
      }
      // 카드에서 시작한 물 주기 미션이면 완료 안내 2가 같은 자리에 뜨므로 토스트는 생략
      if (!notifyMissionDone(result.missionDone)) setToast(`${plant.nickname} 물 주기 완료 · 다음은 ${plant.intervalDays}일 뒤`);
    });
  };

  return (
    <section aria-label="오늘의 돌봄" className="flex flex-col gap-3.5">
      <div className="flex flex-col gap-[26px]">
        <SeedDoctorSay variant="care" message={line} situation={situation} fixedFor={CARE_SITUATIONS} />
        {targets.length > 0 && (
          <div className="flex items-center gap-1.5 px-1">
            <h2 className="flex flex-1 gap-1.5 text-title-2">
              <span className="text-text-primary">오늘의 돌봄</span>
              <span className="text-text-brand">
                <span className="sr-only">완료 </span>
                {doneCount}/{targets.length}
              </span>
            </h2>
          </div>
        )}
      </div>
      {targets.length > 0 && (
        <ul className="-mx-gutter-card flex snap-x snap-mandatory scroll-px-gutter-card gap-3 overflow-x-auto px-gutter-card [scrollbar-width:none]">
          {targets.map((plant) => (
            <TodayCareCard key={plant.id} plant={plant} today={today} onWater={() => water(plant)} />
          ))}
        </ul>
      )}
      {toast && <Toast key={toast} message={toast} onClose={clearToast} />}
    </section>
  );
}

/** Card/Today Care(6059:13703)에서 식물 사진을 뺀 모양(mj 요청 2026-12-09): 이름 줄 → 버튼. 맨 위 물방울 배지("오늘"·"완료")도 뺐다(mj 요청 2026-12-11). 글을 누르면 식물 상세. 물 준 카드는 회색 반투명을 덮고 버튼 "물 줬어요 ✓" */
function TodayCareCard({ plant, today, onWater }: { plant: ManagePlant; today: string; onWater: () => void }) {
  const done = plant.wateredToday;
  return (
    <li className="relative flex w-60 shrink-0 snap-start flex-col overflow-hidden rounded-card bg-bg-default">
      <Link href={`/plants/${plant.id}`} className="flex flex-col gap-2.5 px-3.5 pt-3.5 pb-3">
        <span className="flex flex-col gap-1">
          <NameRow plant={plant} nameClass="text-body-1-bold" />
          <span className="truncate text-caption-1-regular text-text-tertiary">
            D+{plant.daysGrown} · {lastWateredLabel(plant.lastWateredOn, today)}
          </span>
        </span>
      </Link>
      {/* 끝난 카드: 카드 전체에 회색 반투명을 덮는다(누르기는 그대로 통과). 버튼은 그 위에 둔다 */}
      {done && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-bg-subtle/55 transition-opacity duration-(--motion-base) starting:opacity-0 motion-reduce:transition-none"
        />
      )}
      <div className="relative px-3.5 pb-3.5">
        <WaterButton done={done} onWater={onWater} plantName={plant.nickname} className="w-full" />
      </div>
    </li>
  );
}
