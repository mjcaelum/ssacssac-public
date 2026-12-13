// M4 운영자 콘텐츠·검색·게시물 수정의 순수 계산.
import type { BannerStatus } from '../../types/contracts'
import { SEARCH_QUERY_MAX } from './constants'
import { addDays } from './dates'

/** 광고 배너 상태(시안 A-CT-04 "노출 중"/"예정"). 토글이 꺼져 있으면 기간과 상관없이 off */
export function bannerStatus(b: { startsOn: string; endsOn: string; enabled: boolean }, today: string): BannerStatus {
  if (!b.enabled) return 'off'
  if (today < b.startsOn) return 'scheduled'
  if (today > b.endsOn) return 'ended'
  return 'live'
}

/** n주차 기간(시안 A-CT-01 "11.16 ~ 11.22"): 시작일 + 7(n-1) ~ +6 */
export function weekRange(startDate: string, week: number): { startsOn: string; endsOn: string } {
  const startsOn = addDays(startDate, 7 * (week - 1))
  return { startsOn, endsOn: addDays(startsOn, 6) }
}

/** 검색어: 앞뒤 공백 제거, 연속 공백 하나로, SEARCH_QUERY_MAX에서 자름. 비면 null */
export function searchTerm(q: unknown): string | null {
  const t = String(q ?? '').trim().replace(/\s+/g, ' ').slice(0, SEARCH_QUERY_MAX).trim()
  return t || null
}

/**
 * 글자를 코드포인트로 나눈다(이모지 하나 = 1자). 서버 zod·DB char_length와 같게 센다(QA V6 F8).
 * 입력칸 maxLength는 UTF-16 단위라 쓰지 않고 chars(v).slice(0, max).join("")로 자른다.
 */
export const chars = (s: string) => [...s]

type OldPlant = { plantId: string | null; plantName: string }
type NewPlant = { kind: 'mine'; plantId: string } | { kind: 'other'; speciesId: string | null; name: string }

/**
 * 게시물 수정에서 식물이 바뀌었는가. 바뀌지 않았으면 plant_name·species_label 스냅숏을 그대로 둔다
 * (식물이 삭제된 글은 getPostForEdit가 { other, speciesId: null, name: plant_name }로 내보내므로 그대로 오면 안 바뀜).
 */
export function plantChanged(old: OldPlant, next: NewPlant): boolean {
  if (next.kind === 'mine') return next.plantId !== old.plantId
  return old.plantId !== null || next.speciesId !== null || next.name.trim() !== old.plantName
}
