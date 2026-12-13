import { describe, expect, it } from 'vitest'
import { formatPhone, isValidPhone, maskPhone, normalizePhone, phoneInputDigits } from './phone'
import { parseApplicantsCsv, parseCsv } from './csv'
import { isDeliveryLate } from './delivery'
import { toSeoulDate } from './dates'
import { seasonsOverlap } from './season'
import { loginRedirect, safeNext } from './login'
import { seasonInputSchema, applicantInputSchema, applicantInfoSchema } from './schemas'

describe('전화번호', () => {
  it.each([
    ['+82 10-1234-5678', '01012345678'],
    ['+8210-1234-5678', '01012345678'],
    ['010.1234.5678', '01012345678'],
    ['82-10-1234-5678', '01012345678'],
  ])('정규화 %s', (raw, out) => expect(normalizePhone(raw)).toBe(out))
  it('형식 검사', () => {
    expect(isValidPhone('01012345678')).toBe(true)
    expect(isValidPhone('021234567')).toBe(true)
    expect(isValidPhone('1012345678')).toBe(false)
    expect(isValidPhone('0101234567890')).toBe(false)
    expect(isValidPhone('')).toBe(false)
  })
  it('마스킹', () => expect(maskPhone('01012345678')).toBe('010-****-5678'))
})

describe('formatPhone (M-LG-04 하이픈 자동)', () => {
  it.each([
    ['', ''],
    ['010', '010'],
    ['0101', '010-1'],
    ['0101234', '010-1234'],
    ['01012345', '010-123-45'],
    ['0111234567', '011-123-4567'],
    ['01012345678', '010-1234-5678'],
    ['010-1234-5678', '010-1234-5678'],
    ['010123456789', '010-1234-5678'],
  ])('%s → %s', (raw, out) => expect(formatPhone(raw)).toBe(out))
})

describe('phoneInputDigits (M-LG-04 입력 칸)', () => {
  it.each([
    ['+82 10-9999-1001', '01099991001'],
    ['010-9999-1001', '01099991001'],
    ['01099991001', '01099991001'],
    ['010-9999-10019', '01099991001'],
    ['+82 10-9999-100199', '01099991001'],
    ['', ''],
  ])('%s → %s', (raw, out) => expect(phoneInputDigits(raw)).toBe(out))

  it('한 글자씩 치는 중간 상태가 망가지지 않는다', () => {
    const type = (keys: string) => [...keys].reduce((d, k) => phoneInputDigits(formatPhone(d) + k), '')
    expect(type('01099991001')).toBe('01099991001')
    expect(type('+82 1099991001')).toBe('01099991001')
    expect(type('010999910019')).toBe('01099991001')
  })
})

describe('applicantInfoSchema', () => {
  it('이름 앞뒤 공백만 빼고, 번호는 +82·하이픈을 숫자만으로', () => {
    const r = applicantInfoSchema.safeParse({ name: '  김 씨앗 ', phone: '+82 10-1234-5678', agreed: true })
    expect(r.success && r.data).toEqual({ name: '김 씨앗', phone: '01012345678', agreed: true })
    expect(applicantInfoSchema.parse({ name: '김씨앗', phone: '010-1234-5678', agreed: true }).phone).toBe('01012345678')
  })
  it('빈 이름·31자·번호 형식·동의 안 함은 거절', () => {
    expect(applicantInfoSchema.safeParse({ name: '   ', phone: '01012345678', agreed: true }).success).toBe(false)
    expect(applicantInfoSchema.safeParse({ name: 'a'.repeat(31), phone: '01012345678', agreed: true }).success).toBe(false)
    expect(applicantInfoSchema.safeParse({ name: '김씨앗', phone: '1234', agreed: true }).success).toBe(false)
    expect(applicantInfoSchema.safeParse({ name: '김씨앗', phone: '01012345678', agreed: false }).success).toBe(false)
    expect(applicantInfoSchema.safeParse({ name: '김씨앗', phone: '01012345678' }).success).toBe(false)
  })
})

describe('로그인 redirect', () => {
  it('새로 매칭 → 신청 내역, 첫 로그인 흐름 안 끝냄 → M-LG-04(입력 여부 무관), 그 밖 → next 또는 /home', () => {
    const base = { newlyMatched: false, onboarded: false, hasApplicantInput: false, next: '/feed' }
    expect(loginRedirect({ ...base, newlyMatched: true, onboarded: true })).toBe('/welcome/application')
    expect(loginRedirect({ ...base, newlyMatched: true })).toBe('/welcome/application')
    expect(loginRedirect(base)).toBe('/welcome/applicant')
    expect(loginRedirect({ ...base, hasApplicantInput: true })).toBe('/welcome/applicant')
    expect(loginRedirect({ ...base, onboarded: true, next: '/posts/1' })).toBe('/posts/1')
    expect(loginRedirect({ ...base, onboarded: true, next: null })).toBe('/home')
  })
  it('다른 사이트로 가는 next는 버린다', () => {
    expect(safeNext('https://evil.example')).toBeNull()
    expect(safeNext('//evil.example')).toBeNull()
    expect(safeNext('/\\evil.example')).toBeNull()
    expect(safeNext('/home?x=1')).toBe('/home?x=1')
  })
})

describe('CSV', () => {
  it('따옴표·쉼표·따옴표 안 줄바꿈·CRLF·BOM, 줄 번호는 레코드 시작 줄', () => {
    const text = '\uFEFF이름,전화번호\r\n"김, 철수","010-1111-2222"\r\n"줄\n바꿈",01033334444\r\n\r\n"따옴""표",010-5555-6666'
    expect(parseCsv(text)).toEqual([
      { line: 1, cells: ['이름', '전화번호'] },
      { line: 2, cells: ['김, 철수', '010-1111-2222'] },
      { line: 3, cells: ['줄\n바꿈', '01033334444'] },
      { line: 6, cells: ['따옴"표', '010-5555-6666'] },
    ])
  })
  it('닫히지 않은 따옴표는 예외', () => expect(() => parseCsv('a,"b\n')).toThrow())

  it('신청 명단: 정규화, 오류 줄, 중복 번호', () => {
    const text = [
      '이름,전화번호,씨앗 종류',
      '김철수,+82 10-1111-2222,바질',
      ',010-1111-3333,바질',
      '이영희,123,',
      '박민수,010-1111-2222,바질',
      '최지우, 010 4444 5555 ,',
    ].join('\n')
    expect(parseApplicantsCsv(text)).toEqual({
      rows: [
        { line: 2, name: '김철수', phone: '01011112222', speciesName: '바질' },
        { line: 6, name: '최지우', phone: '01044445555', speciesName: null },
      ],
      errors: [
        { line: 3, reason: '이름이 비어 있어요' },
        { line: 4, reason: '전화번호 형식이 아니에요' },
        { line: 5, reason: '2번째 줄과 전화번호가 같아요' },
      ],
    })
  })
  it('열 순서가 달라도 헤더 이름으로 찾는다', () =>
    expect(parseApplicantsCsv('전화번호,씨앗종류,이름\n01011112222,바질,김철수')?.rows).toEqual([
      { line: 2, name: '김철수', phone: '01011112222', speciesName: '바질' },
    ]))
  it('헤더가 없거나 깨진 파일 → null(CSV_INVALID)', () => {
    expect(parseApplicantsCsv('')).toBeNull()
    expect(parseApplicantsCsv('김철수,01011112222')).toBeNull()
    expect(parseApplicantsCsv('이름,전화번호\n"김철수,010')).toBeNull()
  })
})

describe('배송 7일 지남', () => {
  // 발송: 서울 2026-11-10 (UTC 11-10 01:00 = 서울 10:00)
  const shipped = '2026-11-10T01:00:00Z'
  it('발송 + 7일까지는 아님, 그 다음 날부터 지남', () => {
    expect(isDeliveryLate('shipped', shipped, '2026-11-17')).toBe(false)
    expect(isDeliveryLate('shipped', shipped, '2026-11-18')).toBe(true)
  })
  it('서울 날짜 기준(UTC 전날 밤 = 서울 다음 날)', () =>
    expect(isDeliveryLate('shipped', '2026-11-09T16:00:00Z', '2026-11-17')).toBe(false))
  it('배송 표 날짜: UTC 15:00(서울 자정) 경계에서 서울 날짜로 바뀐다', () => {
    expect(toSeoulDate('2026-11-17T14:59:59Z')).toBe('2026-11-17')
    expect(toSeoulDate('2026-11-17T15:00:00Z')).toBe('2026-11-18')
    expect(toSeoulDate('2026-11-17T15:00:00+00:00')).toBe('2026-11-18') // Supabase timestamptz 모양
  })
  it('발송 완료가 아니면 아님', () => {
    expect(isDeliveryLate('received', shipped, '2026-12-30')).toBe(false)
    expect(isDeliveryLate('preparing', null, '2026-12-30')).toBe(false)
    expect(isDeliveryLate('shipped', null, '2026-12-30')).toBe(false)
  })
})

describe('시즌 겹침', () => {
  const s5 = { recruitStart: '2026-10-01', startDate: '2026-11-02' } // 끝: 2026-12-27
  it('끝나는 날 다음 날부터 모집하면 안 겹침', () =>
    expect(seasonsOverlap(s5, { recruitStart: '2026-12-28', startDate: '2027-01-10' })).toBe(false))
  it('끝나는 날에 모집을 시작하면 겹침', () =>
    expect(seasonsOverlap(s5, { recruitStart: '2026-12-27', startDate: '2027-01-10' })).toBe(true))
  it('앞 시즌·포함 관계도 겹침 판정, 순서 무관', () => {
    const before = { recruitStart: '2026-08-01', startDate: '2026-08-05' } // 끝: 2026-09-29
    expect(seasonsOverlap(s5, before)).toBe(false)
    expect(seasonsOverlap(before, s5)).toBe(false)
    expect(seasonsOverlap(s5, { recruitStart: '2026-11-10', startDate: '2026-11-20' })).toBe(true)
  })
})

describe('입력 스키마', () => {
  const season = {
    number: 5,
    startDate: '2026-11-02',
    speciesId: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
    recruitStart: '2026-10-01',
    recruitEnd: '2026-10-20',
    applyUrl: 'https://forms.gle/x',
    contact: '  ',
  }
  it('시즌: 빈 문의처는 null, 모집 기간 뒤집힘·javascript: 링크는 거절', () => {
    expect(seasonInputSchema.parse(season).contact).toBeNull()
    expect(seasonInputSchema.safeParse({ ...season, recruitEnd: '2026-09-01' }).success).toBe(false)
    expect(seasonInputSchema.safeParse({ ...season, applyUrl: 'javascript:alert(1)' }).success).toBe(false)
  })
  it('시즌: 모집 시작일이 시즌 시작일보다 늦으면 거절, 같은 날은 허용', () => {
    expect(seasonInputSchema.safeParse({ ...season, recruitStart: '2026-11-10', recruitEnd: '2026-11-20' }).success).toBe(false)
    expect(seasonInputSchema.safeParse({ ...season, recruitStart: '2026-11-02', recruitEnd: '2026-11-05' }).success).toBe(true)
  })
  it('신청자: 번호 정규화', () => {
    expect(applicantInputSchema.parse({ name: ' 김철수 ', phone: '010-1234-5678', speciesId: null })).toEqual({
      name: '김철수',
      phone: '01012345678',
      speciesId: null,
    })
    expect(applicantInputSchema.safeParse({ name: '김', phone: '123', speciesId: null }).success).toBe(false)
  })
  it('신청자: 수정은 번호를 비우면 그대로, 추가는 번호 필수', () => {
    const id = '7c9e6679-7425-40de-944b-e07fc1f90ae7'
    expect(applicantInputSchema.parse({ id, name: '김', phone: ' ', speciesId: null }).phone).toBeUndefined()
    expect(applicantInputSchema.parse({ id, name: '김', speciesId: null }).phone).toBeUndefined()
    expect(applicantInputSchema.safeParse({ name: '김', speciesId: null }).success).toBe(false)
    expect(applicantInputSchema.safeParse({ name: '김', phone: '', speciesId: null }).success).toBe(false)
  })
})
