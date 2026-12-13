// 물 주기 동작의 결과를 서버 응답 전에 미리 그려 본다(useOptimistic). 계산은 lib/domain 함수 그대로.
// 물 기록이 바뀌면 미룬 날은 지워진다(서버 트리거 watering_logs_change와 같음). 가로 날짜 줄은 wateredDates·nextWateringDate에서 그린다(wateringStrip).
import { isWaterDue, nextWateringDate, snoozeTarget } from "../../../../lib/domain/watering"; // 상대 경로: vitest에 @ 별칭이 없다
import type { Watering } from "../../../../types/contracts";

export type Act = { kind: "water" } | { kind: "snooze" } | { kind: "save"; add: string[]; remove: string[] };

export function predict(s: Watering, act: Act, today: string): Watering {
  if (act.kind === "snooze") return { ...s, isDue: false, nextWateringDate: snoozeTarget(s.nextWateringDate, today) };
  const set = new Set(s.wateredDates);
  if (act.kind === "water") set.add(today);
  else {
    act.add.forEach((d) => set.add(d));
    act.remove.forEach((d) => set.delete(d));
  }
  const wateredDates = [...set].sort().reverse();
  const next = nextWateringDate(wateredDates[0] ?? null, s.intervalDays, null, today);
  return {
    ...s,
    wateredDates,
    nextWateringDate: next,
    isDue: isWaterDue(next, today),
    wateredToday: set.has(today),
  };
}
