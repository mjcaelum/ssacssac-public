import { describe, expect, it } from 'vitest'
import {
  seedToggleError,
  plantCard,
  plantSeedTag,
  postSeedTag,
  sortForHome,
  sortForManage,
  wateringSummary,
  type PlantForCard,
  type SeasonRef,
} from './plants'
import { plantInputSchema, speciesInputSchema } from './schemas'
import { isOwnPath } from './storage-paths'

// 시즌5: 모집 10/1, 시작 11/3 → 11/22는 3주차(active). 시즌4: 지난 시즌.
const s5: SeasonRef = { id: 's5', number: 5, startDate: '2026-11-03', recruitStart: '2026-10-01' }
const s4: SeasonRef = { id: 's4', number: 4, startDate: '2026-04-06', recruitStart: '2026-03-01' }
const today = '2026-11-22'

const base: PlantForCard = {
  id: 'p',
  nickname: '맨드라미',
  imageUrl: null,
  waterIntervalDays: null,
  speciesIntervalDays: 3,
  snoozedTo: null,
  startedOn: '2026-11-06',
  lastWateredOn: '2026-11-18',
  seed: null,
}

describe('시즌 태그', () => {
  it('진행 중 시즌 씨앗: 진하게, 지금 주차', () => {
    expect(plantSeedTag(s5, 's5', today)).toEqual({ seasonNumber: 5, week: 3, tone: 'active' })
  })
  it('진행 중이지만 시작 전(upcoming): 진하게, 주차 없음', () => {
    expect(plantSeedTag(s5, 's5', '2026-10-20')).toEqual({ seasonNumber: 5, week: null, tone: 'active' })
  })
  it('지난 시즌 씨앗: 회색, 주차 없음', () => {
    expect(plantSeedTag(s4, 's5', today)).toEqual({ seasonNumber: 4, week: null, tone: 'ended' })
  })
  it('게시물: 올린 날 주차는 그대로, 시즌이 끝나면 회색', () => {
    expect(postSeedTag(s5, '2026-11-10', 's5', today)).toEqual({ seasonNumber: 5, week: 2, tone: 'active' })
    expect(postSeedTag(s4, '2026-04-20', 's5', today)).toEqual({ seasonNumber: 4, week: 3, tone: 'ended' })
  })
})

describe('식물 카드', () => {
  it('씨앗(간격 null)은 종류 권장 간격, 지난 날도 오늘 물 줄 식물', () => {
    const c = plantCard({ ...base, seed: s5 }, 's5', today)
    expect(c).toMatchObject({ nextWateringDate: '2026-11-21', isDue: true, wateredToday: false, daysGrown: 17 })
  })
  it('오늘 물 줬으면 wateredToday, 다음 날짜는 오늘 + 간격', () => {
    const c = plantCard({ ...base, waterIntervalDays: 7, lastWateredOn: today }, null, today)
    expect(c).toMatchObject({ nextWateringDate: '2026-11-29', isDue: false, wateredToday: true })
  })
  it('기록 없음 → 오늘', () => {
    expect(plantCard({ ...base, lastWateredOn: null }, null, today).nextWateringDate).toBe(today)
  })
  it('직접 입력인데 간격이 없으면 오류(DB check가 막는 경우)', () => {
    expect(() => plantCard({ ...base, speciesIntervalDays: null }, null, today)).toThrow()
  })
})

describe('정렬', () => {
  const card = (id: string, next: string, tone: 'active' | 'ended' | null, createdAt = '2026-11-01T00:00:00Z') => ({
    createdAt,
    card: {
      id,
      nickname: id,
      imageUrl: null,
      nextWateringDate: next,
      isDue: false,
      wateredToday: false,
      daysGrown: 1,
      seedTag: tone ? { seasonNumber: 5, week: null, tone } : null,
    },
  })
  const list = [
    card('a', '2026-11-25', null),
    card('seed', '2026-11-30', 'active'),
    card('old', '2026-11-23', 'ended'),
    card('b', '2026-11-23', null, '2026-10-01T00:00:00Z'),
  ]
  it('홈: 다음 물 줄 날, 같으면 먼저 등록한 것', () => {
    expect(sortForHome(list).map((c) => c.id)).toEqual(['b', 'old', 'a', 'seed'])
  })
  it('관리: 진행 중 시즌 씨앗 먼저, 지난 시즌 씨앗은 고정 없음', () => {
    expect(sortForManage(list).map((c) => c.id)).toEqual(['seed', 'b', 'old', 'a'])
  })
})

describe('물 주기 카드', () => {
  const dates = ['2026-11-18', '2026-11-15', '2026-11-13']
  it('요약: 간격·다음 날·물 준 날 전체', () => {
    const w = wateringSummary(dates, 3, null, today)
    expect(w).toMatchObject({ nextWateringDate: '2026-11-21', isDue: true, wateredToday: false, intervalDays: 3, wateredDates: dates })
  })
  it('미룬 날이 더 늦으면 미룬 날, 그날까지는 오늘 물 줄 식물이 아님', () => {
    expect(wateringSummary(dates, 3, '2026-11-23', today)).toMatchObject({ nextWateringDate: '2026-11-23', isDue: false })
  })
  it('기록 없음', () => {
    expect(wateringSummary([], 3, null, today)).toMatchObject({ nextWateringDate: today, wateredDates: [] })
  })
})

describe('씨앗 토글 잠금', () => {
  it('씨앗 식물은 끌 수 없고, 켜기·유지·일반 식물은 된다', () => {
    expect(seedToggleError('s5', false)).toBe('SEED_LOCKED')
    expect(seedToggleError('s5', true)).toBeNull()
    expect(seedToggleError(null, true)).toBeNull()
    expect(seedToggleError(null, false)).toBeNull()
  })
})

describe('사진 경로', () => {
  it('내 폴더만', () => {
    expect(isOwnPath('users/u1/plants/a.jpg', 'u1', 'plants')).toBe(true)
    expect(isOwnPath('users/u2/plants/a.jpg', 'u1', 'plants')).toBe(false)
    expect(isOwnPath('users/u1/posts/a.jpg', 'u1', 'plants')).toBe(false)
    expect(isOwnPath('users/u1/plants/../x.jpg', 'u1', 'plants')).toBe(false)
    expect(isOwnPath('users/u1/plants/x/y.jpg', 'u1', 'plants')).toBe(false)
  })
})

describe('입력 검증', () => {
  const ok = {
    nickname: ' 베란다 맨드라미 ',
    speciesId: '7f1d1c3e-1b2a-4c3d-9e8f-0a1b2c3d4e5f',
    customSpecies: null,
    location: 'veranda',
    waterIntervalDays: null,
    photoPath: null,
    isSeedForest: false,
  }
  it('식물: 별명 1~12자(앞뒤 공백 제거), 종류 둘 중 하나, 직접 입력은 간격 필수', () => {
    expect(plantInputSchema.safeParse(ok).success).toBe(true)
    expect(plantInputSchema.safeParse({ ...ok, nickname: '   ' }).success).toBe(false)
    expect(plantInputSchema.safeParse({ ...ok, nickname: '열세글자열세글자열세글자열' }).success).toBe(false)
    expect(plantInputSchema.safeParse({ ...ok, speciesId: null, customSpecies: '' }).success).toBe(false)
    expect(plantInputSchema.safeParse({ ...ok, speciesId: null, customSpecies: '토종 밀' }).success).toBe(false)
    expect(plantInputSchema.safeParse({ ...ok, speciesId: null, customSpecies: '토종 밀', waterIntervalDays: 4 }).success).toBe(true)
    expect(plantInputSchema.safeParse({ ...ok, waterIntervalDays: 61 }).success).toBe(false)
  })
  it('식물 정보: 적정 기온 범위, 기본 그림은 admin/species 경로만', () => {
    const sp = { name: '맨드라미', imagePath: null, sunlight: '', waterIntervalDays: 3, soil: null, tempMin: 15, tempMax: 25, winterMin: 10 }
    expect(speciesInputSchema.parse(sp).sunlight).toBeNull()
    expect(speciesInputSchema.safeParse({ ...sp, tempMin: 30 }).success).toBe(false)
    expect(speciesInputSchema.safeParse({ ...sp, imagePath: 'users/x/plants/a.jpg' }).success).toBe(false)
  })
})
