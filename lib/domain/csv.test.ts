import { describe, expect, it } from 'vitest'
import { csvCell, parsePhoneCsv, unmatchedPhoneRows } from './csv'

describe('A-EV-02 참여 확인 CSV(parsePhoneCsv)', () => {
  it('헤더에 전화번호 열이 없으면 null(CSV_INVALID)', () => {
    expect(parsePhoneCsv('01011112222\n01033334444')).toBeNull()
    expect(parsePhoneCsv('')).toBeNull()
    expect(parsePhoneCsv('전화번호\n"010')).toBeNull()
  })
  it('BOM을 떼고 헤더를 찾는다, 다른 열은 무시', () => {
    expect(parsePhoneCsv('﻿이름,전화 번호\n김철수,010-1111-2222')).toEqual([{ line: 2, phone: '01011112222', valid: true }])
  })
  it('+82 번호는 0으로 시작하는 숫자로', () => {
    expect(parsePhoneCsv('전화번호\n+82 10-1111-2222')).toEqual([{ line: 2, phone: '01011112222', valid: true }])
  })
  it('형식이 아닌 번호는 적힌 그대로(앞뒤 공백만 뺀다) valid false', () => {
    expect(parsePhoneCsv('전화번호\n 12-34 \n\n010 3333 4444')).toEqual([
      { line: 2, phone: '12-34', valid: false },
      { line: 4, phone: '01033334444', valid: true },
    ])
  })
})

describe('A-EV-02 못 이은 줄(unmatchedPhoneRows, QA V6 admin F2)', () => {
  const owners = new Set(['01011112222', '01033334444'])
  it('계정이 있는 번호는 이은 줄, 없는 번호·형식이 아닌 번호는 못 이은 줄', () => {
    const rows = [
      { line: 2, phone: '01011112222', valid: true },
      { line: 3, phone: '01099998888', valid: true },
      { line: 4, phone: '12-34', valid: false },
    ]
    expect(unmatchedPhoneRows(rows, owners)).toEqual([
      { row: 3, phone: '01099998888' },
      { row: 4, phone: '12-34' },
    ])
  })
  it('같은 번호가 다시 나온 줄은 못 이은 줄(첫 줄만 이은 줄)', () => {
    const rows = [
      { line: 2, phone: '01011112222', valid: true },
      { line: 3, phone: '01033334444', valid: true },
      { line: 4, phone: '01011112222', valid: true },
    ]
    expect(unmatchedPhoneRows(rows, owners)).toEqual([{ row: 4, phone: '01011112222' }])
  })
  it('계정이 없는 번호가 두 번 나오면 두 줄 다 못 이은 줄', () => {
    const rows = [
      { line: 2, phone: '01099998888', valid: true },
      { line: 3, phone: '01099998888', valid: true },
    ]
    expect(unmatchedPhoneRows(rows, new Map())).toEqual([
      { row: 2, phone: '01099998888' },
      { row: 3, phone: '01099998888' },
    ])
  })
})

describe('csvCell(참여 확인 CSV 내려받기 칸)', () => {
  it('쉼표·따옴표·줄바꿈이 있으면 따옴표로 감싸고 "는 ""로, 아니면 그대로', () => {
    expect(csvCell('싹싹이')).toBe('싹싹이')
    expect(csvCell('a,b')).toBe('"a,b"')
    expect(csvCell('a"b')).toBe('"a""b"')
    expect(csvCell('a\nb')).toBe('"a\nb"')
    expect(csvCell('a\rb')).toBe('a\rb') // 예전 지역 함수 cell과 같게 \r만으로는 감싸지 않는다
  })
})
