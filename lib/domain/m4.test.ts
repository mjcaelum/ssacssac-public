import { describe, expect, it } from 'vitest'
import { bannerStatus, plantChanged, searchTerm, weekRange } from './content'
import { bannerInputSchema, careWeekSchema, guideWeekSchema, isUuid, nicknameSchema, serviceSettingsSchema } from './schemas'
import { containsPattern } from './feed'

describe('bannerStatus', () => {
  const b = { startsOn: '2026-11-15', endsOn: '2026-11-30', enabled: true }
  it('기간 안이면 live, 경계 포함', () => {
    expect(bannerStatus(b, '2026-11-15')).toBe('live')
    expect(bannerStatus(b, '2026-11-30')).toBe('live')
  })
  it('시작 전 scheduled, 끝난 뒤 ended', () => {
    expect(bannerStatus(b, '2026-11-14')).toBe('scheduled')
    expect(bannerStatus(b, '2026-12-01')).toBe('ended')
  })
  it('토글이 꺼지면 기간과 상관없이 off', () => {
    expect(bannerStatus({ ...b, enabled: false }, '2026-11-20')).toBe('off')
  })
})

describe('weekRange', () => {
  it('1주차·3주차·8주차 기간(시안 11.02 시작)', () => {
    expect(weekRange('2026-11-02', 1)).toEqual({ startsOn: '2026-11-02', endsOn: '2026-11-08' })
    expect(weekRange('2026-11-02', 3)).toEqual({ startsOn: '2026-11-16', endsOn: '2026-11-22' })
    expect(weekRange('2026-11-02', 8)).toEqual({ startsOn: '2026-12-21', endsOn: '2026-12-27' })
  })
})

describe('searchTerm', () => {
  it('공백 정리, 빈 값은 null', () => {
    expect(searchTerm('  몬스  테라 ')).toBe('몬스 테라')
    expect(searchTerm('   ')).toBeNull()
    expect(searchTerm(undefined)).toBeNull()
  })
  it('40자에서 자른다', () => {
    expect(searchTerm('가'.repeat(100))).toHaveLength(40)
  })
  it('%·_는 ilike 패턴에서 글자로', () => {
    expect(containsPattern(searchTerm('100%_x')!)).toBe('%100\\%\\_x%')
  })
})

describe('plantChanged', () => {
  const old = { plantId: 'p1', plantName: '맨드라미' }
  it('같은 내 식물이면 안 바뀜, 다른 식물이면 바뀜', () => {
    expect(plantChanged(old, { kind: 'mine', plantId: 'p1' })).toBe(false)
    expect(plantChanged(old, { kind: 'mine', plantId: 'p2' })).toBe(true)
  })
  it('내 식물 → 직접 입력은 바뀜', () => {
    expect(plantChanged(old, { kind: 'other', speciesId: null, name: '맨드라미' })).toBe(true)
  })
  it('식물이 삭제된 글: 같은 이름으로 그대로 오면 안 바뀜, 이름·종류를 고르면 바뀜', () => {
    const gone = { plantId: null, plantName: '빨강이' }
    expect(plantChanged(gone, { kind: 'other', speciesId: null, name: '빨강이' })).toBe(false)
    expect(plantChanged(gone, { kind: 'other', speciesId: null, name: '파랑이' })).toBe(true)
    expect(plantChanged(gone, { kind: 'other', speciesId: '00000000-0000-4000-8000-000000000000', name: '빨강이' })).toBe(true)
  })
})

describe('M4 schemas', () => {
  it('닉네임 2~12자, 앞뒤 공백 제거', () => {
    expect(nicknameSchema.parse('  mj  ')).toBe('mj')
    expect(nicknameSchema.safeParse('m').success).toBe(false)
    expect(nicknameSchema.safeParse('가'.repeat(13)).success).toBe(false)
    // 코드포인트로 센다(DB char_length와 같음): 이모지 7개 = 7자 통과, 13개 = 거절, 1개 = 2자 미만
    expect(nicknameSchema.safeParse('🌱'.repeat(7)).success).toBe(true)
    expect(nicknameSchema.safeParse('🌱'.repeat(13)).success).toBe(false)
    expect(nicknameSchema.safeParse('🌱').success).toBe(false)
  })
  it('돌봄 문구 30자·안내 40자, 빈 값은 null', () => {
    expect(careWeekSchema.parse({ careText: ' ', writeHint: '' })).toEqual({ careText: null, writeHint: null })
    expect(careWeekSchema.safeParse({ careText: '가'.repeat(31), writeHint: null }).success).toBe(false)
    expect(careWeekSchema.safeParse({ careText: null, writeHint: '가'.repeat(41) }).success).toBe(false)
  })
  it('가이드 할 일: 빈 줄은 빼고 최대 3줄, 줄마다 30자', () => {
    expect(guideWeekSchema.parse({ title: 't', body: '', todos: ['a', ' ', 'b'] }).todos).toEqual(['a', 'b'])
    expect(guideWeekSchema.safeParse({ title: null, body: null, todos: ['a', 'b', 'c', 'd'] }).success).toBe(false)
    expect(guideWeekSchema.safeParse({ title: null, body: null, todos: ['가'.repeat(31)] }).success).toBe(false)
  })
  const banner = {
    imagePath: 'admin/banners/abc',
    smallText: '서울환경연합 캠페인',
    largeText: '일회용 컵 대신 텀블러',
    linkUrl: 'https://kfem.or.kr/x',
    startsOn: '2026-11-15',
    endsOn: '2026-11-30',
    enabled: true,
  }
  it('배너: admin/banners/ 경로만, http(s) 링크만, 기간 순서', () => {
    expect(bannerInputSchema.safeParse(banner).success).toBe(true)
    expect(bannerInputSchema.safeParse({ ...banner, imagePath: 'users/u1/posts/a.jpg' }).success).toBe(false)
    expect(bannerInputSchema.safeParse({ ...banner, imagePath: 'admin/banners/../species/x' }).success).toBe(false)
    expect(bannerInputSchema.safeParse({ ...banner, linkUrl: 'javascript:alert(1)' }).success).toBe(false)
    expect(bannerInputSchema.safeParse({ ...banner, linkUrl: 'ftp://x.org' }).success).toBe(false)
    expect(bannerInputSchema.safeParse({ ...banner, endsOn: '2026-11-01' }).success).toBe(false)
    expect(bannerInputSchema.safeParse({ ...banner, smallText: '가'.repeat(21) }).success).toBe(false)
  })
})

describe('서비스 설정·uuid 스키마(REFACTOR로 공통화한 것)', () => {
  it('빈 글자는 null, 문의처는 앞뒤 공백 제거, 주소는 http(s)만', () => {
    const r = serviceSettingsSchema.parse({ contact: '  02-1234  ', termsUrl: '', privacyUrl: null, applyUrl: 'https://a.org' })
    expect(r).toEqual({ contact: '02-1234', termsUrl: null, privacyUrl: null, applyUrl: 'https://a.org' })
    expect(serviceSettingsSchema.parse({ contact: '   ', termsUrl: '', privacyUrl: '', applyUrl: '' }).contact).toBeNull()
    expect(serviceSettingsSchema.safeParse({ contact: null, termsUrl: 'ftp://a.org', privacyUrl: null, applyUrl: null }).success).toBe(false)
  })
  it('isUuid', () => {
    expect(isUuid('00000000-0000-4000-8000-000000000001')).toBe(true)
    expect(isUuid('nope')).toBe(false)
    expect(isUuid(undefined)).toBe(false)
  })
})
