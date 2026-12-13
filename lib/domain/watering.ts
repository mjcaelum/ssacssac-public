import { addDays, diffDays } from './dates'

type IntervalSource = { water_interval_days: number | null }

/** 식물 간격이 없으면(씨앗의 숲 씨앗) 종류 권장값 */
export function effectiveInterval(plant: IntervalSource, species: IntervalSource | null): number {
  const days = plant.water_interval_days ?? species?.water_interval_days
  if (days == null) throw new Error('물 주기 간격이 없습니다(직접 입력 식물은 간격이 필수).')
  return days
}

/** 기록 없음 → today. 있으면 last + interval. 미룬 날이 더 늦으면 미룬 날 */
export function nextWateringDate(
  lastWateredOn: string | null,
  interval: number,
  snoozedTo: string | null,
  today: string,
): string {
  const base = lastWateredOn ? addDays(lastWateredOn, interval) : today
  return snoozedTo && snoozedTo > base ? snoozedTo : base
}

/** 지난 날도 "오늘 물 줄 식물"로 본다(05 Q6) */
export function isWaterDue(next: string, today: string): boolean {
  return next <= today
}

/** "아직 축축해요": max(next, today) + 1 */
export function snoozeTarget(next: string, today: string): string {
  return addDays(next > today ? next : today, 1)
}

/** D+N, 시작한 날 = 1(오늘 키우기 시작했으면 D+1, 2026-12-09 요청. 예전에는 시작한 날 = 0) */
export function daysGrown(startedOn: string, today: string): number {
  return diffDays(startedOn, today) + 1
}
