import { describe, expect, it } from 'vitest'
import { LETTER_GREETING_MAX, SEASON_WEEKS } from './constants'
import { fillLetterGreetings, LETTER_GREETING_DEFAULTS as D, letterCheckInRange, letterChecks } from './letter'
import { guideWeekSchema, letterCheckSchema, letterGreetingSchema, letterGreetingsSchema } from './schemas'

describe('fillLetterGreetings (LETTER-GREET)', () => {
  it('모두 비면 기본 문구 10개', () => {
    const g = fillLetterGreetings({ env: null, weeks: [], empty: null })
    expect(g).toEqual(D)
    expect(g.weeks).toHaveLength(SEASON_WEEKS)
  })

  it('저장된 문구는 그대로, 빈 칸만 기본 문구', () => {
    const weeks = [null, '둘째 주 인사', undefined, '', '   ', null, null, '마지막 주']
    const g = fillLetterGreetings({ env: '환경 인사', weeks, empty: null })
    expect(g.env).toBe('환경 인사')
    expect(g.empty).toBe(D.empty)
    expect(g.weeks).toEqual([D.weeks[0], '둘째 주 인사', D.weeks[2], D.weeks[3], D.weeks[4], D.weeks[5], D.weeks[6], '마지막 주'])
  })

  it('weeks가 길어도 8개만', () => {
    const g = fillLetterGreetings({ env: null, weeks: Array(12).fill('x'), empty: null })
    expect(g.weeks).toHaveLength(SEASON_WEEKS)
  })

  it('기본 문구는 모두 한도 안의 한 줄', () => {
    for (const s of [D.env, D.empty, ...D.weeks]) {
      expect(s.length).toBeLessThanOrEqual(LETTER_GREETING_MAX)
      expect(s).not.toMatch(/[\r\n]/)
      expect(s).toBe(s.trim())
    }
    expect(D.weeks).toHaveLength(SEASON_WEEKS)
  })
})

describe('letterGreetingSchema', () => {
  it('앞뒤 공백을 지우고 빈 값은 null', () => {
    expect(letterGreetingSchema.parse('  안녕  ')).toBe('안녕')
    expect(letterGreetingSchema.parse('   ')).toBeNull()
    expect(letterGreetingSchema.parse('')).toBeNull()
    expect(letterGreetingSchema.parse(null)).toBeNull()
  })

  it('줄바꿈·한도 초과는 거절(끝의 줄바꿈은 지움)', () => {
    expect(letterGreetingSchema.safeParse('첫 줄\n둘째 줄').success).toBe(false)
    expect(letterGreetingSchema.safeParse('a\rb').success).toBe(false)
    expect(letterGreetingSchema.parse('한 줄\n')).toBe('한 줄')
    expect(letterGreetingSchema.safeParse('가'.repeat(LETTER_GREETING_MAX)).success).toBe(true)
    expect(letterGreetingSchema.safeParse('가'.repeat(LETTER_GREETING_MAX + 1)).success).toBe(false)
  })

  it('letterGreetingsSchema는 env·empty 둘 다 필요', () => {
    expect(letterGreetingsSchema.parse({ env: ' a ', empty: '' })).toEqual({ env: 'a', empty: null })
    expect(letterGreetingsSchema.safeParse({ env: 'a' }).success).toBe(false)
  })

  it('guideWeekSchema greeting: 빼면 undefined(그대로 둠), 비우면 null', () => {
    const base = { title: '제목', body: '', todos: [] }
    expect(guideWeekSchema.parse(base).greeting).toBeUndefined()
    expect(guideWeekSchema.parse({ ...base, greeting: ' ' }).greeting).toBeNull()
    expect(guideWeekSchema.parse({ ...base, greeting: ' 인사 ' }).greeting).toBe('인사')
    expect(guideWeekSchema.safeParse({ ...base, greeting: 'a\nb' }).success).toBe(false)
  })
})

describe('숙제 체크 (LETTER-CHECK)', () => {
  const counts = [3, 3, 0, 2, 2, 2, 2, 3]

  it('letterChecks: 늘 8주, 주마다 할 일 수만큼, 체크한 줄만 true', () => {
    const c = letterChecks([{ week: 1, item_index: 0 }, { week: 1, item_index: 2 }, { week: 8, item_index: 1 }], counts)
    expect(c).toHaveLength(SEASON_WEEKS)
    expect(c.map((w) => w.length)).toEqual(counts)
    expect(c[0]).toEqual([true, false, true])
    expect(c[7]).toEqual([false, true, false])
    expect(c[1]).toEqual([false, false, false])
  })

  it('letterChecks: 범위 밖 행(할 일이 줄었거나 주차가 이상함)은 버린다', () => {
    const c = letterChecks([{ week: 3, item_index: 0 }, { week: 4, item_index: 2 }, { week: 9, item_index: 0 }, { week: 0, item_index: 0 }], counts)
    expect(c[2]).toEqual([])
    expect(c[3]).toEqual([false, false])
    expect(c.flat().some(Boolean)).toBe(false)
  })

  it('letterChecks: 할 일 수 배열이 모자라면 0개', () => {
    expect(letterChecks([], [2])).toEqual([[false, false], [], [], [], [], [], [], []])
  })

  it('letterCheckInRange', () => {
    expect(letterCheckInRange(1, 0, 3)).toBe(true)
    expect(letterCheckInRange(8, 2, 3)).toBe(true)
    expect(letterCheckInRange(1, 3, 3)).toBe(false)
    expect(letterCheckInRange(5, 2, 2)).toBe(false)
    expect(letterCheckInRange(0, 0, 3)).toBe(false)
    expect(letterCheckInRange(9, 0, 3)).toBe(false)
    expect(letterCheckInRange(1, -1, 3)).toBe(false)
    expect(letterCheckInRange(1, 0.5, 3)).toBe(false)
    expect(letterCheckInRange(1, 0, 0)).toBe(false)
  })

  it('letterCheckSchema', () => {
    expect(letterCheckSchema.safeParse({ week: 1, itemIndex: 0, checked: true }).success).toBe(true)
    expect(letterCheckSchema.safeParse({ week: 8, itemIndex: 2, checked: false }).success).toBe(true)
    expect(letterCheckSchema.safeParse({ week: 0, itemIndex: 0, checked: true }).success).toBe(false)
    expect(letterCheckSchema.safeParse({ week: 9, itemIndex: 0, checked: true }).success).toBe(false)
    expect(letterCheckSchema.safeParse({ week: 1, itemIndex: 3, checked: true }).success).toBe(false)
    expect(letterCheckSchema.safeParse({ week: 1, itemIndex: -1, checked: true }).success).toBe(false)
    expect(letterCheckSchema.safeParse({ week: 1, itemIndex: 0, checked: 'yes' }).success).toBe(false)
  })
})
