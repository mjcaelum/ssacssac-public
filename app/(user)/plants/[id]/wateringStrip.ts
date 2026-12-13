// M-MG-02 물 주기 가로 달력의 칸 목록(mj 요청 2026-11-29). 오른쪽 끝 = max(다음 물 줄 날, 오늘), 그 앞은 과거로 끝없이.
// 배열은 끝 날짜부터 과거 순(index 0 = 맨 오른쪽). 화면은 dir="rtl"로 그려 0번이 오른쪽에 온다.
import { addDays } from "../../../../lib/domain/dates"; // 상대 경로: vitest에 @ 별칭이 없다
import type { Watering } from "../../../../types/contracts";

export type StripDay = { date: string; watered: boolean; isToday: boolean; isNext: boolean };

export function wateringStrip(w: Pick<Watering, "nextWateringDate" | "wateredDates">, today: string, count: number): StripDay[] {
  const end = w.nextWateringDate > today ? w.nextWateringDate : today; // 밀렸으면 오늘이 끝
  const watered = new Set(w.wateredDates);
  return Array.from({ length: count }, (_, i) => {
    const date = addDays(end, -i);
    return { date, watered: watered.has(date), isToday: date === today, isNext: date === w.nextWateringDate };
  });
}
