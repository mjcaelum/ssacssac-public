import { describe, expect, it } from 'vitest'
import { chunk, countBy } from './collections'
import { byWeek } from './season'

describe('chunk', () => {
  it('순서대로 size개씩, 마지막은 남은 만큼, 빈 배열은 []', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
    expect(chunk([1, 2], 2)).toEqual([[1, 2]])
    expect(chunk([], 200)).toEqual([])
  })
})

describe('countBy', () => {
  it('key별 개수, null·undefined key는 세지 않는다', () => {
    const m = countBy([{ k: 'a' }, { k: 'b' }, { k: 'a' }, { k: null }, {}], (x: { k?: string | null }) => x.k)
    expect([...m.entries()]).toEqual([
      ['a', 2],
      ['b', 1],
    ])
  })
})

describe('byWeek', () => {
  it('길이 8, i번째 = week i+1인 첫 줄, 없으면 undefined', () => {
    const rows = [{ week: 3, v: 'a' }, { week: 1, v: 'b' }, { week: 3, v: 'c' }, { week: 9, v: 'x' }]
    const w = byWeek(rows)
    expect(w).toHaveLength(8)
    expect(w[0]?.v).toBe('b')
    expect(w[1]).toBeUndefined()
    expect(w[2]?.v).toBe('a')
    expect(byWeek(null)).toEqual(Array(8).fill(undefined))
  })
})
