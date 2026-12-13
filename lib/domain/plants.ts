// 내 식물 카드·정렬·물 기록 검사(M-MG-01~02, M-HM-02). DB 행을 받아 계약 모양으로 바꾸는 순수 함수.
import type { PlantCard, SeedTag, Watering } from '../../types/contracts'
import { seasonPhase, seasonWeek, seedTagTone } from './season'
import { daysGrown, effectiveInterval, isWaterDue, nextWateringDate } from './watering'

export type SeasonRef = { id: string; number: number; startDate: string; recruitStart: string }

/** 식물의 시즌 태그. 진행 중 시즌 씨앗이면 진하게, active 기간이면 지금 주차 */
export function plantSeedTag(seed: SeasonRef | null, currentSeasonId: string | null, today: string): SeedTag | null {
  if (!seed) return null
  const phase = seasonPhase(seed, today)
  const tone = seedTagTone(seed.id, currentSeasonId, phase)
  return { seasonNumber: seed.number, week: tone === 'active' && phase === 'active' ? seasonWeek(seed.startDate, today) : null, tone }
}

/** 게시물의 시즌 태그. 주차 = 올린 날(서울) 기준, 바뀌지 않는다 */
export function postSeedTag(seed: SeasonRef | null, postedOn: string, currentSeasonId: string | null, today: string): SeedTag | null {
  if (!seed) return null
  return {
    seasonNumber: seed.number,
    week: seasonWeek(seed.startDate, postedOn),
    tone: seedTagTone(seed.id, currentSeasonId, seasonPhase(seed, today)),
  }
}

export type PlantForCard = {
  id: string
  nickname: string
  imageUrl: string | null
  waterIntervalDays: number | null
  speciesIntervalDays: number | null
  snoozedTo: string | null
  startedOn: string
  lastWateredOn: string | null
  seed: SeasonRef | null
}

export function plantCard(p: PlantForCard, currentSeasonId: string | null, today: string): PlantCard {
  const next = nextWateringDate(
    p.lastWateredOn,
    effectiveInterval({ water_interval_days: p.waterIntervalDays }, { water_interval_days: p.speciesIntervalDays }),
    p.snoozedTo,
    today,
  )
  return {
    id: p.id,
    nickname: p.nickname,
    imageUrl: p.imageUrl,
    nextWateringDate: next,
    isDue: isWaterDue(next, today),
    wateredToday: p.lastWateredOn === today,
    daysGrown: daysGrown(p.startedOn, today),
    seedTag: plantSeedTag(p.seed, currentSeasonId, today),
  }
}

type Sortable = { card: PlantCard; createdAt: string }
const byNext = (a: Sortable, b: Sortable) =>
  a.card.nextWateringDate.localeCompare(b.card.nextWateringDate) || a.createdAt.localeCompare(b.createdAt)

/** 홈: 다음 물 줄 날 오름차순(같으면 먼저 등록한 것) */
export function sortForHome(list: Sortable[]): PlantCard[] {
  return [...list].sort(byNext).map((x) => x.card)
}

/** 관리 홈 고정 그룹: 진행 중 시즌 씨앗 0, 나머지 1 */
export const managePinned = (p: { seedTag: { tone: string } | null }) => (p.seedTag?.tone === 'active' ? 0 : 1)

/** 관리 홈 비교: 진행 중 시즌 씨앗 먼저 → 다음 물 줄 날 → 먼저 등록한 것 */
export function compareManage(
  a: Pick<PlantCard, 'seedTag' | 'nextWateringDate'> & { createdAt: string },
  b: Pick<PlantCard, 'seedTag' | 'nextWateringDate'> & { createdAt: string },
): number {
  return (
    managePinned(a) - managePinned(b) ||
    a.nextWateringDate.localeCompare(b.nextWateringDate) ||
    a.createdAt.localeCompare(b.createdAt)
  )
}

/** 관리 홈: 진행 중 시즌 씨앗 먼저, 그 안과 나머지는 다음 물 줄 날 순 */
export function sortForManage(list: Sortable[]): PlantCard[] {
  return [...list]
    .sort((a, b) => compareManage({ ...a.card, createdAt: a.createdAt }, { ...b.card, createdAt: b.createdAt }))
    .map((x) => x.card)
}

/** 화면이 가진 관리 홈 목록(createdAt 포함)을 서버와 같은 순서로(낙관적 갱신 뒤에도 서버가 다시 그릴 순서와 같게) */
export function manageOrder<T extends Pick<PlantCard, 'seedTag' | 'nextWateringDate'> & { createdAt: string }>(list: T[]): T[] {
  return [...list].sort(compareManage)
}

/** 씨앗 토글 잠금(mj 결정 2026-11-23): 이미 씨앗인 식물은 끌 수 없다. DB plants_guard도 같은 검사 */
export function seedToggleError(oldSeedSeasonId: string | null, isSeedForest: boolean): 'SEED_LOCKED' | null {
  return oldSeedSeasonId && !isSeedForest ? 'SEED_LOCKED' : null
}

/** 사용자 사진 경로 검사. 정본은 storage-paths.ts(예전 자리에서도 쓸 수 있게 다시 내보낸다) */
export { isOwnPath } from './storage-paths'

/** 식물 상세 물 주기 카드(v1.6). datesDesc = 물 준 날 최신순 */
export function wateringSummary(datesDesc: string[], intervalDays: number, snoozedTo: string | null, today: string): Watering {
  const next = nextWateringDate(datesDesc[0] ?? null, intervalDays, snoozedTo, today)
  return {
    nextWateringDate: next,
    isDue: isWaterDue(next, today),
    wateredToday: datesDesc[0] === today,
    intervalDays,
    wateredDates: datesDesc,
  }
}
