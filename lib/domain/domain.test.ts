import { describe, expect, it } from 'vitest'
import { addDays, diffDays, toSeoulDate, todaySeoul } from './dates'
import { feedSeasonFilters, seasonEndDate, seasonPhase, seasonWeek, seedTagTone } from './season'
import { daysGrown, effectiveInterval, isWaterDue, nextWateringDate, snoozeTarget } from './watering'
import { tempAlert } from './weather'
import { contactOf, normalizePhone } from './phone'
import { homeSlot, letterCard, LETTER_FALLBACK, type HomeSlotInput } from './home-slot'
import { ERROR_MESSAGES } from '../../types/contracts'
import { DELIVERY_NOTICE_TEXT, STAGES } from './delivery'
import { SEASON_LAST_DAY, UPLOAD_MAX_BYTES } from './constants'

describe('서울 날짜', () => {
  it('서울 00:30은 UTC로 전날 15:30이지만 서울 날짜를 돌려준다', () => {
    expect(todaySeoul(new Date('2026-11-21T15:30:00Z'))).toBe('2026-11-22')
    expect(todaySeoul(new Date('2026-11-21T14:59:59Z'))).toBe('2026-11-21')
    expect(toSeoulDate('2026-12-31T15:00:00Z')).toBe('2027-01-01')
  })
  it('연도 경계', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
    expect(diffDays('2026-12-30', '2027-01-02')).toBe(3)
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
  })
})

describe('nextWateringDate (date-rules 표)', () => {
  const today = '2026-11-22'
  it('물 준 기록 없음 → 오늘', () => expect(nextWateringDate(null, 3, null, today)).toBe(today))
  it('마지막 11/20, 간격 3 → 11/23', () => expect(nextWateringDate('2026-11-20', 3, null, today)).toBe('2026-11-23'))
  it('11/23에 아직 축축해요 → 11/24', () => {
    const snoozed = snoozeTarget('2026-11-23', '2026-11-23')
    expect(snoozed).toBe('2026-11-24')
    expect(nextWateringDate('2026-11-20', 3, snoozed, '2026-11-23')).toBe('2026-11-24')
    expect(isWaterDue('2026-11-24', '2026-11-23')).toBe(false) // 같은 날 다시 못 누름
  })
  it('지난 예정일은 그대로, 오늘 물 줄 식물로 본다', () => {
    expect(nextWateringDate('2026-11-17', 3, null, today)).toBe('2026-11-20')
    expect(isWaterDue('2026-11-20', today)).toBe(true)
  })
  it('지난 날에 미루면 오늘 + 1', () => expect(snoozeTarget('2026-11-20', today)).toBe('2026-11-23'))
  it('오늘 물 줌 → 오늘 + 간격', () => expect(nextWateringDate(today, 3, null, today)).toBe('2026-11-25'))
  it('미룬 날보다 새 물 기록이 더 늦으면 물 기록 기준', () =>
    expect(nextWateringDate(today, 3, '2026-11-23', today)).toBe('2026-11-25'))
  it('연도를 넘는 물 줄 날', () => expect(nextWateringDate('2026-12-30', 5, null, '2026-12-30')).toBe('2027-01-04'))
})

describe('effectiveInterval', () => {
  it('식물 값 우선, 없으면 종류 권장값', () => {
    expect(effectiveInterval({ water_interval_days: 5 }, { water_interval_days: 3 })).toBe(5)
    expect(effectiveInterval({ water_interval_days: null }, { water_interval_days: 3 })).toBe(3)
    expect(() => effectiveInterval({ water_interval_days: null }, null)).toThrow()
  })
})

describe('daysGrown', () => {
  it('시작한 날 = 1', () => {
    expect(daysGrown('2026-11-22', '2026-11-22')).toBe(1)
    expect(daysGrown('2026-12-25', '2027-01-01')).toBe(8)
  })
})

describe('seasonWeek / seasonPhase', () => {
  const start = '2026-12-28'
  it('date-rules 표', () => {
    expect(seasonWeek(start, '2026-12-27')).toBeLessThanOrEqual(0)
    expect(seasonWeek(start, start)).toBe(1)
    expect(seasonWeek(start, '2027-01-03')).toBe(1)
    expect(seasonWeek(start, '2027-01-04')).toBe(2)
    expect(seasonWeek(start, addDays(start, 55))).toBe(8)
    expect(seasonWeek(start, addDays(start, 56))).toBe(9)
  })
  it('끝나는 날 = 시작 + 55', () => expect(seasonEndDate(start)).toBe('2027-02-21'))
  it('상태 경계', () => {
    const s = { recruitStart: '2026-12-01', startDate: start }
    expect(seasonPhase(s, '2026-11-30')).toBe('before')
    expect(seasonPhase(s, '2026-12-01')).toBe('upcoming')
    expect(seasonPhase(s, '2026-12-27')).toBe('upcoming')
    expect(seasonPhase(s, start)).toBe('active')
    expect(seasonPhase(s, '2027-02-21')).toBe('active')
    expect(seasonPhase(s, '2027-02-22')).toBe('ended')
  })
  it('seedTagTone', () => {
    expect(seedTagTone('s5', 's5', 'active')).toBe('active')
    expect(seedTagTone('s4', 's5', 'ended')).toBe('ended')
    expect(seedTagTone('s4', null, 'ended')).toBe('ended')
  })
  it('feedSeasonFilters: 시작한 시즌만, 번호 큰 순, 끝난 시즌은 8주차', () => {
    const seasons = [
      { number: 5, start_date: '2026-09-01' }, // 끝남
      { number: 7, start_date: '2027-03-01' }, // 모집 중(시작 전)
      { number: 6, start_date: start }, // 진행 중
    ]
    expect(feedSeasonFilters(seasons, '2027-01-04')).toEqual([
      { seasonNumber: 6, currentWeek: 2 },
      { seasonNumber: 5, currentWeek: 8 },
    ])
    expect(feedSeasonFilters(seasons, start)[0]).toEqual({ seasonNumber: 6, currentWeek: 1 })
    expect(feedSeasonFilters([], start)).toEqual([])
  })
})

describe('tempAlert', () => {
  const species = { temp_min: 15, temp_max: 30, winter_min: 10 }
  it('실내·날씨 없음 → null', () => {
    expect(tempAlert('indoor', species, { tmin: -5, tmax: 0 })).toBeNull()
    expect(tempAlert('veranda', species, null)).toBeNull()
  })
  it('추움은 겨울 최저 기준, 없으면 적정 하한', () => {
    expect(tempAlert('veranda', species, { tmin: -2, tmax: 5 })).toEqual({ kind: 'cold', tmin: -2, limit: 10 })
    expect(tempAlert('window', species, { tmin: 12, tmax: 20 })).toBeNull()
    expect(tempAlert('window', { ...species, winter_min: null }, { tmin: 12, tmax: 20 })).toEqual({
      kind: 'cold',
      tmin: 12,
      limit: 15,
    })
  })
  it('더움, 둘 다면 추움만', () => {
    expect(tempAlert('outdoor', species, { tmin: 20, tmax: 33 })).toEqual({ kind: 'hot', tmax: 33, limit: 30 })
    expect(tempAlert('outdoor', species, { tmin: 5, tmax: 33 })?.kind).toBe('cold')
  })
})

describe('normalizePhone / contactOf', () => {
  it.each([
    ['010-1234-5678', '01012345678'],
    ['+82 10-1234-5678', '01012345678'],
    ['+82 010-1234-5678', '01012345678'],
    ['010 1234 5678', '01012345678'],
    ['02-123-4567', '021234567'],
  ])('%s → %s', (raw, out) => expect(normalizePhone(raw)).toBe(out))

  it('시즌 문의처 우선, 없으면 기본, 둘 다 없으면 null', () => {
    expect(contactOf('02-735-7000', 'a@b.org')).toEqual({ kind: 'phone', value: '02-735-7000', href: 'tel:027357000' })
    expect(contactOf(null, 'a@b.org')).toEqual({ kind: 'email', value: 'a@b.org', href: 'mailto:a@b.org' })
    expect(contactOf('  ', null)).toBeNull()
  })
})

describe('homeSlot', () => {
  const season = {
    id: 's5',
    number: 5,
    recruitStart: '2026-12-01',
    recruitEnd: '2026-12-15',
    startDate: '2026-12-28',
    applyUrl: 'https://forms.example/5',
  }
  const base: HomeSlotInput = {
    today: '2027-01-05',
    current: season,
    isApplicant: true,
    seedPlants: [
      { id: 'p2', seasonId: 's5', createdAt: '2026-12-21T00:00:00Z' },
      { id: 'p1', seasonId: 's5', createdAt: '2026-12-20T00:00:00Z' },
    ],
    lastEnded: null,
    next: null,
  }

  it('active 시즌 씨앗이 있으면 자리는 비고 싹싹레터 카드', () => {
    expect(homeSlot(base)).toBeNull()
    expect(letterCard({ ...base, careText: '새싹을 찍어 보세요' })).toEqual({ seasonNumber: 5, week: 2, text: '새싹을 찍어 보세요' })
    expect(letterCard({ ...base, careText: ' ' })).toEqual({ seasonNumber: 5, week: 2, text: LETTER_FALLBACK })
    expect(letterCard({ ...base, careText: null })).toEqual({ seasonNumber: 5, week: 2, text: LETTER_FALLBACK })
  })
  it('싹싹레터 카드: 시작 전·씨앗 없음·시즌 없음이면 null', () => {
    expect(letterCard({ ...base, today: '2026-12-20', careText: null })).toBeNull()
    expect(letterCard({ ...base, seedPlants: [], careText: null })).toBeNull()
    expect(letterCard({ ...base, current: null, careText: null })).toBeNull()
  })
  it('soon: 시작 전 씨앗 있음', () =>
    expect(homeSlot({ ...base, today: '2026-12-20' })).toEqual({ kind: 'soon', seasonNumber: 5, startDate: '2026-12-28' }))
  it('신청자인데 씨앗 식물이 없으면 숨김', () => expect(homeSlot({ ...base, seedPlants: [] })).toBeNull())
  it('apply: 미신청자, 모집 기간', () =>
    expect(homeSlot({ ...base, today: '2026-12-10', isApplicant: false, seedPlants: [] })).toEqual({
      kind: 'apply',
      seasonNumber: 5,
      recruitEnd: '2026-12-15',
      applyUrl: season.applyUrl,
    }))
  it('미신청자, 모집 끝남 → 숨김', () =>
    expect(homeSlot({ ...base, isApplicant: false, seedPlants: [] })).toBeNull())

  const between: HomeSlotInput = {
    ...base,
    today: '2027-02-25',
    current: null,
    isApplicant: false,
    lastEnded: { id: 's5', number: 5, startDate: '2026-12-28' }, // 2027-02-21에 끝남
  }
  it('ended: 끝난 지 7일 이내, 씨앗 있음, 다음 시즌 없음', () =>
    expect(homeSlot(between)).toEqual({ kind: 'ended', seasonNumber: 5 }))
  it('끝난 지 7일 넘으면 숨김', () => expect(homeSlot({ ...between, today: '2027-03-01' })).toBeNull())
  it('지난 시즌 씨앗이 없으면 숨김', () => expect(homeSlot({ ...between, seedPlants: [] })).toBeNull())
  it('nextSeason: 다음 시즌이 있으면 ended보다 먼저', () =>
    expect(homeSlot({ ...between, next: { ...season, id: 's6', number: 6, recruitStart: '2027-05-01', recruitEnd: '2027-05-15' } })).toEqual({
      kind: 'nextSeason',
      seasonNumber: 6,
      recruitStart: '2027-05-01',
      recruitEnd: '2027-05-15',
      applyUrl: season.applyUrl,
    }))
  it('아무 시즌도 없으면 null', () => expect(homeSlot({ ...between, lastEnded: null })).toBeNull())
})

describe('상수로 조립한 문구는 리팩토링 전 문자열과 같다', () => {
  it('ERROR_MESSAGES', () => {
    expect(ERROR_MESSAGES.PLANT_LIMIT).toBe('식물은 10개까지 등록할 수 있어요')
    expect(ERROR_MESSAGES.GROUP_LIMIT).toBe('모임장인 모임은 2개까지 만들 수 있어요')
    expect(ERROR_MESSAGES.BOARD_LIMIT).toBe('게시판은 4개까지 만들 수 있어요')
  })
  it('배송 문구·순서와 진행 중 시즌 범위', () => {
    expect(DELIVERY_NOTICE_TEXT.shipped).toBe('씨앗을 보냈어요. 우편이라 보통 3~4일 걸려요')
    expect(STAGES).toEqual(['confirmed', 'preparing', 'shipped', 'received'])
    expect(SEASON_LAST_DAY).toBe(55)
    expect(UPLOAD_MAX_BYTES).toBe(5 * 1024 * 1024)
  })
})
