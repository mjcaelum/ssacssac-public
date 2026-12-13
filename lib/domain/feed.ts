// 피드 커서·인기 기간(M-FD-01·05, M-HM-02). 순수 함수.
import { z } from 'zod'
import { POPULAR_DAYS } from './constants'
import { addDays } from './dates'

/** keyset 커서: 마지막 글의 (응원 수), 올린 시각, id. 인기 정렬만 c가 있다 */
export type FeedCursor = { c?: number; t: string; i: string }

/** 커서 = JSON의 base64url. 잘못된 커서(깨졌거나 스키마에 안 맞음)는 null */
function cursorCodec<T>(schema: z.ZodType<T>) {
  return {
    encode: (cur: T): string => Buffer.from(JSON.stringify(cur)).toString('base64url'),
    decode: (raw: string): T | null => {
      try {
        const parsed = schema.safeParse(JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')))
        return parsed.success ? parsed.data : null
      } catch {
        return null
      }
    },
  }
}

const feedCodec = cursorCodec<FeedCursor>(
  z.object({ c: z.number().int().min(0).optional(), t: z.iso.datetime({ offset: true }), i: z.uuid() }),
)
export const encodeCursor = feedCodec.encode
export const decodeCursor = feedCodec.decode

/**
 * limit+1개를 받아 limit개와 다음 커서로 나눈다. 더 없으면 nextCursor null("모두 봤어요").
 * cursorOf는 그 쪽 마지막 줄로 커서 문자열을 만든다(커서 모양은 부르는 곳이 정함).
 */
export function pageBy<T>(rows: T[], limit: number, cursorOf: (last: T) => string): { rows: T[]; nextCursor: string | null } {
  const page = rows.slice(0, limit)
  const last = page[page.length - 1]
  return { rows: page, nextCursor: rows.length > limit && last ? cursorOf(last) : null }
}

/** 피드 글 쪽: 인기 정렬이면 커서에 응원 수(c)도 넣는다 */
export function toPage<T extends { id: string; created_at: string; cheer_count?: number }>(
  rows: T[],
  limit: number,
  popular: boolean,
): { rows: T[]; nextCursor: string | null } {
  return pageBy(rows, limit, (last) =>
    encodeCursor(popular ? { c: last.cheer_count ?? 0, t: last.created_at, i: last.id } : { t: last.created_at, i: last.id }),
  )
}

/** M-MY-05 북마크한 이웃 커서: 마지막 줄의 최근 공개 글 시각(없으면 null)과 사람 id */
type NeighborCursor = { t: string | null; i: string }

const neighborCodec = cursorCodec<NeighborCursor>(z.object({ t: z.iso.datetime({ offset: true }).nullable(), i: z.uuid() }))
export const encodeNeighborCursor = neighborCodec.encode
export const decodeNeighborCursor = neighborCodec.decode

/** PostgREST or() 값: 큰따옴표로 감싸 쉼표·괄호·점을 글자로 다룬다 */
export function quoteFilterValue(v: string): string {
  return `"${v.replace(/["\\]/g, (c) => `\\${c}`)}"`
}

/**
 * keyset 다음 쪽 조건(PostgREST or() 값): desc면 (col, idCol) < (t, i), asc면 > (t, i).
 * t는 인용(quoteFilterValue), i는 uuid라 그대로.
 */
export function keysetAfter(col: string, idCol: string, dir: 'asc' | 'desc', cur: { t: string; i: string }): string {
  const op = dir === 'desc' ? 'lt' : 'gt'
  const t = quoteFilterValue(cur.t)
  return `${col}.${op}.${t},and(${col}.eq.${t},${idCol}.${op}.${cur.i})`
}

/** 최신순 keyset 다음 쪽 조건: (created_at, id) < (t, i) */
export function latestAfterFilter(cur: FeedCursor): string {
  return keysetAfter('created_at', 'id', 'desc', cur)
}

/** PostgREST or() 값: 빈 조각(false)은 빼고 쉼표로 잇는다 */
export function orOf(parts: (string | false)[]): string {
  return parts.filter((p): p is string => !!p).join(',')
}

/** "col이 ids 중 하나" 조건. ids가 비면 false(orOf가 뺀다) */
export function inList(col: string, ids: string[]): string | false {
  return ids.length > 0 && `${col}.in.(${ids.join(',')})`
}

/** ilike 패턴: %·_·\ 는 글자로 */
export function containsPattern(q: string): string {
  return `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`
}

/** 인기(최근 7일): 오늘 포함 서울 날짜 7일, 그 첫날 0시(서울)부터 */
export function popularSince(today: string): string {
  return new Date(`${addDays(today, -(POPULAR_DAYS - 1))}T00:00:00+09:00`).toISOString()
}

/** M-MY-01 환경활동 커서: 마지막 줄의 정렬 날짜(서울 'YYYY-MM-DD')와 활동 id */
type DateCursor = { d: string; i: string }

const dateCodec = cursorCodec<DateCursor>(z.object({ d: z.iso.date(), i: z.uuid() }))
export const encodeDateCursor = dateCodec.encode
export const decodeDateCursor = dateCodec.decode
