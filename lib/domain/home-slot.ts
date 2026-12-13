import type { HomeSlot, LetterCard } from '../../types/contracts'
import { diffDays } from './dates'
import { seasonEndDate, seasonPhase, seasonWeek } from './season'

type SeasonInfo = {
  id: string
  number: number
  recruitStart: string
  recruitEnd: string
  startDate: string
  applyUrl: string
}

export type HomeSlotInput = {
  today: string
  /** 진행 중(upcoming·active) 시즌 */
  current: SeasonInfo | null
  /** current 시즌 신청 명단에 내가 있는가 */
  isApplicant: boolean
  /** 내 식물 중 seed_season_id가 있는 것 */
  seedPlants: { id: string; seasonId: string; createdAt: string }[]
  /** 가장 최근에 끝난 시즌 */
  lastEnded: Pick<SeasonInfo, 'id' | 'number' | 'startDate'> | null
  /** 모집 전(before) 다음 시즌 */
  next: SeasonInfo | null
}

const ENDED_NOTICE_DAYS = 7

/** 확성기 배너 자리의 시즌 안내(02-contracts homeSlot 규칙 v1.6, 위에서부터 처음 맞는 것). 배송 배너가 있으면 화면이 그것을 먼저 그린다 */
export function homeSlot(input: HomeSlotInput): HomeSlot | null {
  const { today, current, next, lastEnded } = input

  if (current) {
    if (input.seedPlants.some((p) => p.seasonId === current.id)) {
      // active면 자리는 비고 대신 싹싹레터 카드(letterCard)
      return seasonPhase(current, today) === 'upcoming' ? { kind: 'soon', seasonNumber: current.number, startDate: current.startDate } : null
    }
    if (!input.isApplicant && current.recruitStart <= today && today <= current.recruitEnd) {
      return { kind: 'apply', seasonNumber: current.number, recruitEnd: current.recruitEnd, applyUrl: current.applyUrl }
    }
    return null
  }

  if (next) {
    return {
      kind: 'nextSeason',
      seasonNumber: next.number,
      recruitStart: next.recruitStart,
      recruitEnd: next.recruitEnd,
      applyUrl: next.applyUrl,
    }
  }

  if (
    lastEnded &&
    input.seedPlants.some((p) => p.seasonId === lastEnded.id) &&
    diffDays(seasonEndDate(lastEnded.startDate), today) <= ENDED_NOTICE_DAYS
  ) {
    return { kind: 'ended', seasonNumber: lastEnded.number }
  }
  return null
}

export const LETTER_FALLBACK = '이번 주 싹싹레터가 도착했어요' // care_text가 비었을 때 (Claude 결정)

/**
 * 싹싹레터 카드: 진행 중 시즌이 active이고 내 식물 중 그 시즌 씨앗이 있을 때. text = 그 주 care_text.
 * care_text가 비면 기본 문구(LETTER_FALLBACK). 홈 전용(식물 상세 배너는 2026-12-09에 없어짐)
 */
export function letterCard(input: {
  today: string
  current: Pick<SeasonInfo, 'id' | 'number' | 'recruitStart' | 'startDate'> | null
  seedPlants: { seasonId: string }[]
  careText: string | null
}): LetterCard | null {
  const { today, current } = input
  if (!current || seasonPhase(current, today) !== 'active' || !input.seedPlants.some((p) => p.seasonId === current.id)) return null
  return { seasonNumber: current.number, week: seasonWeek(current.startDate, today), text: input.careText?.trim() || LETTER_FALLBACK }
}
