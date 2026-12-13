// 싹싹레터(M-HM-05) 씨앗 박사 인사 문구(LETTER-GREET, mj 요청 2026-12-09).
// 운영자가 시즌별로 고칠 수 있고(A-CT-02 /admin/guide), 비워 두면(null) 아래 기본 문구가 나온다.
// 서버(getLetter·getSeasonWeeks)·사용자 화면·운영자 화면(placeholder)이 모두 이 기본값 한 곳을 본다.
import type { LetterGreetings } from '../../types/contracts' // 상대 경로: vitest에 @ 별칭이 없다
import { SEASON_WEEKS } from './constants'

/** 저장된 원본. null(또는 빈 값) = 기본 문구 */
export type StoredLetterGreetings = {
  env: string | null
  weeks: (string | null | undefined)[] // 인덱스 0 = 1주. 모자라면 기본 문구
  empty: string | null
}

/** 기본 문구. 식물 종류와 상관없는 말만 쓴다(글 내용은 시즌마다 운영자가 쓴다) */
export const LETTER_GREETING_DEFAULTS: LetterGreetings = {
  env: '씨앗 박사예요. 심기 전에 이 식물이 좋아하는 환경부터 적어 줄게요.',
  weeks: [
    '반가워요, 씨앗 박사예요! 첫 알림장을 적어 줄게요.',
    '한 주 동안 잘 지냈나요? 씨앗 박사예요.',
    '벌써 3주차예요. 오늘도 씨앗 박사가 왔어요.',
    '씨앗 박사예요. 식물이 하루하루 달라지고 있죠?',
    '어느새 절반을 넘었어요. 씨앗 박사예요.',
    '씨앗 박사예요. 이번 주도 같이 들여다봐요.',
    '이제 얼마 남지 않았어요. 씨앗 박사예요.',
    '마지막 알림장이에요. 여기까지 함께해 줘서 고마워요.',
  ],
  empty: '이 주차 알림장은 아직 쓰는 중이에요. 조금만 기다려 주세요!',
}

/** 숙제 체크 행(letter_checks 중 이 시즌 것) */
export type LetterCheckRow = { week: number; item_index: number }

/**
 * 숙제 체크 모양(LETTER-CHECK): 늘 SEASON_WEEKS개, [w - 1]은 그 주 할 일 수와 같은 길이의 불리언 배열.
 * todoCounts[i] = (i + 1)주 할 일 개수. 범위 밖 행(할 일이 줄어든 경우 등)은 버린다
 */
export function letterChecks(rows: LetterCheckRow[], todoCounts: number[]): boolean[][] {
  const out = Array.from({ length: SEASON_WEEKS }, (_, i) => Array<boolean>(todoCounts[i] ?? 0).fill(false))
  for (const r of rows) {
    const week = out[r.week - 1]
    if (week && r.item_index >= 0 && r.item_index < week.length) week[r.item_index] = true
  }
  return out
}

/** 체크할 수 있는 줄인지: week 1~8, itemIndex가 그 주 할 일 개수 안 */
export function letterCheckInRange(week: number, itemIndex: number, todoCount: number): boolean {
  return (
    Number.isInteger(week) && week >= 1 && week <= SEASON_WEEKS &&
    Number.isInteger(itemIndex) && itemIndex >= 0 && itemIndex < todoCount
  )
}

const pick = (stored: string | null | undefined, fallback: string) => stored?.trim() || fallback

/** 저장된 인사에 기본 문구를 채운다. 결과의 weeks는 늘 SEASON_WEEKS개 */
export function fillLetterGreetings(stored: StoredLetterGreetings): LetterGreetings {
  const d = LETTER_GREETING_DEFAULTS
  return {
    env: pick(stored.env, d.env),
    weeks: Array.from({ length: SEASON_WEEKS }, (_, i) => pick(stored.weeks[i], d.weeks[i])),
    empty: pick(stored.empty, d.empty),
  }
}
