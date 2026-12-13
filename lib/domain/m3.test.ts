import { describe, expect, it } from 'vitest'
import {
  containsPattern,
  decodeCursor,
  encodeCursor,
  inList,
  keysetAfter,
  orOf,
  latestAfterFilter,
  pageBy,
  popularSince,
  quoteFilterValue,
  toPage,
  type FeedCursor,
} from './feed'
import { postSeedTag } from './plants'
import { commentBodySchema, feedQuerySchema, postInputSchema } from './schemas'

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

describe('커서', () => {
  it('왕복하고 PostgREST 시각(마이크로초)도 받는다', () => {
    const cur = { c: 3, t: '2026-11-22T01:02:03.123456+00:00', i: id(1) }
    expect(decodeCursor(encodeCursor(cur))).toEqual(cur)
    expect(decodeCursor(encodeCursor({ t: cur.t, i: cur.i }))).toEqual({ t: cur.t, i: cur.i })
  })
  it('망가진 커서는 null', () => {
    expect(decodeCursor('abc')).toBeNull()
    expect(decodeCursor(encodeCursor({ t: 'x', i: id(1) }))).toBeNull()
    expect(decodeCursor(Buffer.from('{"t":"2026-11-22T00:00:00Z","i":"no"}').toString('base64url'))).toBeNull()
  })
  it('limit+1개면 다음 커서, 아니면 null(모두 봤어요)', () => {
    const rows = [1, 2, 3].map((n) => ({ id: id(n), created_at: `2026-11-2${n}T00:00:00+00:00`, cheer_count: n }))
    const page = toPage(rows, 2, true)
    expect(page.rows.map((r) => r.id)).toEqual([id(1), id(2)])
    expect(decodeCursor(page.nextCursor!)).toEqual({ c: 2, t: rows[1].created_at, i: id(2) })
    expect(toPage(rows, 3, false).nextCursor).toBeNull()
    expect(toPage([], 3, false)).toEqual({ rows: [], nextCursor: null })
  })
  it('keyset 필터는 시각을 따옴표로 감싼다', () => {
    expect(latestAfterFilter({ t: '2026-11-22T01:02:03.5+00:00', i: id(7) })).toBe(
      `created_at.lt."2026-11-22T01:02:03.5+00:00",and(created_at.eq."2026-11-22T01:02:03.5+00:00",id.lt.${id(7)})`,
    )
    expect(quoteFilterValue('a"b,c')).toBe('"a\\"b,c"')
    expect(containsPattern('50%_x')).toBe('%50\\%\\_x%')
  })
  it('keysetAfter: desc는 지금의 소모임 sort_at 문자열, asc는 gt(멤버 목록·참여 확인)', () => {
    expect(keysetAfter('sort_at', 'id', 'desc', { t: 'T', i: id(1) })).toBe(`sort_at.lt."T",and(sort_at.eq."T",id.lt.${id(1)})`)
    expect(keysetAfter('joined_at', 'user_id', 'asc', { t: '2026-11-22T00:00:00+00:00', i: id(2) })).toBe(
      `joined_at.gt."2026-11-22T00:00:00+00:00",and(joined_at.eq."2026-11-22T00:00:00+00:00",user_id.gt.${id(2)})`,
    )
  })
  it('orOf·inList: 빈 id 목록은 조건에서 빠진다', () => {
    expect(orOf(['body.ilike."%a%"', inList('user_id', [id(1), id(2)])])).toBe(`body.ilike."%a%",user_id.in.(${id(1)},${id(2)})`)
    expect(orOf(['name.ilike."%a%"', inList('leader_id', [])])).toBe('name.ilike."%a%"')
  })
  it('pageBy: 빈 배열·정확히 limit·limit+1', () => {
    const cursorOf = (n: number) => `c${n}`
    expect(pageBy([], 2, cursorOf)).toEqual({ rows: [], nextCursor: null })
    expect(pageBy([1, 2], 2, cursorOf)).toEqual({ rows: [1, 2], nextCursor: null })
    expect(pageBy([1, 2, 3], 2, cursorOf)).toEqual({ rows: [1, 2], nextCursor: 'c2' })
  })
})

/** feed_posts와 같은 규칙(응원 desc, 시각 desc, id desc)으로 정렬·keyset을 흉내 내 동점에서 빠짐·중복이 없는지 본다 */
describe('인기 정렬 keyset', () => {
  type Row = { id: string; created_at: string; cheer_count: number }
  const key = (r: Row) => [r.cheer_count, r.created_at, r.id] as const
  const less = (a: Row, c: { c?: number; t: string; i: string }) => {
    const [x, y, z] = key(a)
    return x < c.c! || (x === c.c && (y < c.t || (y === c.t && z < c.i)))
  }
  const order = (a: Row, b: Row) => b.cheer_count - a.cheer_count || b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id)
  it('같은 응원 수·같은 시각이 섞여도 모든 글이 한 번씩', () => {
    const all: Row[] = Array.from({ length: 47 }, (_, n) => ({
      id: id(n),
      created_at: `2026-11-2${n % 3}T00:00:00+00:00`,
      cheer_count: n % 4,
    }))
    const seen: string[] = []
    let cursor: string | null = null
    do {
      const after: FeedCursor | null = cursor ? decodeCursor(cursor)! : null
      const rows: Row[] = all
        .filter((r) => !after || less(r, after))
        .sort(order)
        .slice(0, 6)
      const page: { rows: Row[]; nextCursor: string | null } = toPage(rows, 5, true)
      seen.push(...page.rows.map((r) => r.id))
      cursor = page.nextCursor
    } while (cursor)
    expect(seen).toHaveLength(all.length)
    expect(new Set(seen).size).toBe(all.length)
    expect(seen).toEqual([...all].sort(order).map((r) => r.id))
  })
})

describe('인기 기간', () => {
  it('오늘 포함 7일, 첫날 서울 0시', () => {
    expect(popularSince('2026-11-22')).toBe('2026-11-15T15:00:00.000Z')
  })
})

describe('씨앗의 숲 태그·주차', () => {
  const s5 = { id: 's5', number: 5, startDate: '2026-11-08', recruitStart: '2026-10-01' }
  it('주차는 올린 날 기준, 진행 중 시즌이면 진하게', () => {
    expect(postSeedTag(s5, '2026-11-08', 's5', '2026-11-22')).toEqual({ seasonNumber: 5, week: 1, tone: 'active' })
    expect(postSeedTag(s5, '2026-11-21', 's5', '2026-11-22')).toEqual({ seasonNumber: 5, week: 2, tone: 'active' })
  })
  it('시즌이 끝나면 회색, 태그 없는 글은 null', () => {
    expect(postSeedTag(s5, '2026-11-21', null, '2027-02-01')).toEqual({ seasonNumber: 5, week: 2, tone: 'ended' })
    expect(postSeedTag(null, '2026-11-21', 's5', '2026-11-22')).toBeNull()
  })
})

describe('입력 검증', () => {
  const base = { photoPaths: ['users/u/posts/a.jpg'], body: '', plant: { kind: 'mine', plantId: id(1) }, isPrivate: false }
  it('사진 1~4장, 같은 사진 두 번 안 됨', () => {
    expect(postInputSchema.safeParse(base).success).toBe(true)
    expect(postInputSchema.safeParse({ ...base, photoPaths: [] }).success).toBe(false)
    expect(postInputSchema.safeParse({ ...base, photoPaths: ['a', 'b', 'c', 'd', 'e'] }).success).toBe(false)
    expect(postInputSchema.safeParse({ ...base, photoPaths: ['a', 'a'] }).success).toBe(false)
  })
  it('글 500자, 식물 필수', () => {
    expect(postInputSchema.safeParse({ ...base, body: 'a'.repeat(500) }).success).toBe(true)
    expect(postInputSchema.safeParse({ ...base, body: 'a'.repeat(501) }).success).toBe(false)
    expect(postInputSchema.safeParse({ ...base, plant: undefined }).success).toBe(false)
    expect(postInputSchema.safeParse({ ...base, plant: { kind: 'other', speciesId: null, name: '  ' } }).success).toBe(false)
    expect(postInputSchema.safeParse({ ...base, plant: { kind: 'other', speciesId: null, name: '애플민트' } }).success).toBe(true)
  })
  it('댓글 1~200자(공백만은 안 됨)', () => {
    expect(commentBodySchema.safeParse('좋아요').success).toBe(true)
    expect(commentBodySchema.safeParse('   ').success).toBe(false)
    expect(commentBodySchema.safeParse('a'.repeat(201)).success).toBe(false)
  })
  it('피드 조건', () => {
    expect(feedQuerySchema.safeParse({ filter: 'season', season: 5, week: 3, sort: 'latest' }).success).toBe(true)
    expect(feedQuerySchema.safeParse({ filter: 'season', season: 5, week: 9, sort: 'latest' }).success).toBe(false)
    expect(feedQuerySchema.safeParse({ filter: 'season', week: 3, sort: 'latest' }).success).toBe(false)
    expect(feedQuerySchema.safeParse({ filter: 'all', sort: 'latest', species: null }).success).toBe(true)
    expect(feedQuerySchema.safeParse({ filter: 'x' }).success).toBe(false)
  })
})
