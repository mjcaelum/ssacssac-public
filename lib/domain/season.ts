import { addDays, diffDays } from './dates'
import { SEASON_LAST_DAY, SEASON_WEEKS } from './constants'

type SeasonPhase = 'before' | 'upcoming' | 'active' | 'ended'
type SeasonDates = { recruitStart: string; startDate: string }

/** 8주차 마지막 날 = 시작일 + 55 */
export function seasonEndDate(startDate: string): string {
  return addDays(startDate, SEASON_LAST_DAY)
}

export function seasonPhase(season: SeasonDates, today: string): SeasonPhase {
  if (today < season.recruitStart) return 'before'
  if (today < season.startDate) return 'upcoming'
  if (today <= seasonEndDate(season.startDate)) return 'active'
  return 'ended'
}

/** floor((date - start) / 7) + 1. 시작 전은 0 이하, 8주차 뒤는 9 이상 */
export function seasonWeek(startDate: string, date: string): number {
  return Math.floor(diffDays(startDate, date) / 7) + 1
}

/** M-FD-01 시즌 필터 탭: 시작한 시즌만(모집 중·준비 중 제외), 번호 큰 순. currentWeek는 최대 8(끝난 시즌 = 8) */
export function feedSeasonFilters(seasons: { number: number; start_date: string }[], today: string) {
  return seasons
    .filter((s) => s.start_date <= today)
    .sort((a, b) => b.number - a.number)
    .map((s) => ({ seasonNumber: s.number, currentWeek: Math.min(seasonWeek(s.start_date, today), SEASON_WEEKS) }))
}

/** 1~8주차 칸(길이 SEASON_WEEKS): i번째 = week i+1인 첫 줄, 없으면 undefined */
export function byWeek<T extends { week: number }>(rows: readonly T[] | null | undefined): (T | undefined)[] {
  return Array.from({ length: SEASON_WEEKS }, (_, i) => rows?.find((r) => r.week === i + 1))
}

/** 지난 시즌 씨앗이면 회색(ended) */
export function seedTagTone(
  seasonId: string,
  currentSeasonId: string | null,
  phase: SeasonPhase,
): 'active' | 'ended' {
  return seasonId === currentSeasonId && (phase === 'upcoming' || phase === 'active') ? 'active' : 'ended'
}

/** 두 시즌의 살아 있는 기간 [모집 시작, 8주차 마지막 날]이 겹치는가. DB 제약 seasons_no_overlap과 같은 규칙 */
export function seasonsOverlap(a: SeasonDates, b: SeasonDates): boolean {
  return a.recruitStart <= seasonEndDate(b.startDate) && b.recruitStart <= seasonEndDate(a.startDate)
}
