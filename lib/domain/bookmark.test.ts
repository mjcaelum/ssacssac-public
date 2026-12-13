import { describe, expect, it } from 'vitest'
import { decodeDateCursor, decodeNeighborCursor, encodeDateCursor, encodeNeighborCursor } from './feed'
import { bookmarkSchema } from './schemas'

const id = '11111111-1111-4111-8111-111111111111'

describe('이웃 북마크 (M-MY-05, 2026-11-26)', () => {
  it('커서: 글 시각 있음·없음 둘 다 되돌려 읽는다', () => {
    for (const cur of [{ t: '2026-11-26T10:00:00.123456+00:00', i: id }, { t: null, i: id }]) {
      expect(decodeNeighborCursor(encodeNeighborCursor(cur))).toEqual(cur)
    }
  })
  it('잘못된 커서는 null', () => {
    expect(decodeNeighborCursor('nope')).toBeNull()
    expect(decodeNeighborCursor(encodeNeighborCursor({ t: 'x', i: id }))).toBeNull()
    expect(decodeNeighborCursor(Buffer.from(JSON.stringify({ t: null, i: 'abc' })).toString('base64url'))).toBeNull()
  })
  it('bookmarkSchema: uuid와 boolean만', () => {
    expect(bookmarkSchema.safeParse({ userId: id, on: true }).success).toBe(true)
    expect(bookmarkSchema.safeParse({ userId: 'abc', on: true }).success).toBe(false)
    expect(bookmarkSchema.safeParse({ userId: id, on: 'yes' }).success).toBe(false)
  })
})

describe('환경활동 커서', () => {
  it('왕복하고, 잘못된 값은 null', () => {
    const c = { d: '2026-11-30', i: '11111111-1111-4111-8111-111111111111' }
    expect(decodeDateCursor(encodeDateCursor(c))).toEqual(c)
    expect(decodeDateCursor('x')).toBeNull()
    expect(decodeDateCursor(encodeDateCursor({ d: '2026-11-30T00:00:00Z', i: c.i }))).toBeNull()
  })
})
