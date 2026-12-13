import 'server-only'
// A-FD-01 피드 관리 읽기: 게시물·댓글·신고 탭(02-contracts 8장). 운영자 세션 + RLS(운영자 정책).
import type { AdminCommentRow, AdminPostRow, Page } from '@/types/contracts'
import { ADMIN_PAGE } from '@/lib/domain/constants'
import { countBy } from '@/lib/domain/collections'
import {
  containsPattern,
  decodeCursor,
  encodeCursor,
  inList,
  latestAfterFilter,
  orOf,
  pageBy,
  quoteFilterValue,
  toPage,
} from '@/lib/domain/feed'
import { chipOf, chipsFor, seedTagger } from '../posts'
import { adminQuery, nicknameIds } from '../search'
import { imageUrl, requireAdmin, type Supabase } from '../session'

const empty = { items: [], nextCursor: null }
/** A-FD-01 신고 탭: 신고 1건 이상인 기록(나만 보기·숨긴 글 포함), 신고 수 desc → 최신순. q = 내용 또는 작성자 */
export async function listReportedPostsAdmin(opts: { q?: string; cursor?: string } = {}): Promise<Page<AdminPostRow>> {
  const supabase = await requireAdmin()
  const after = opts.cursor ? decodeCursor(opts.cursor) : null
  if (opts.cursor && (!after || after.c === undefined)) return empty
  const q = adminQuery(opts.q)
  const { data, error } = await supabase.rpc('reported_posts_admin', {
    ...(q ? { p_q: q } : {}),
    ...(after ? { p_after_count: after.c, p_after_at: after.t, p_after_id: after.i } : {}),
    p_limit: ADMIN_PAGE + 1,
  })
  if (error) throw new Error(`reported_posts_admin: ${error.message}`)
  const page = pageBy(data, ADMIN_PAGE, (last) => encodeCursor({ c: last.report_count, t: last.created_at, i: last.id }))
  const { data: posts, error: postsError } = page.rows.length
    ? await supabase.from('posts').select(ADMIN_POST_COLS).in('id', page.rows.map((p) => p.id))
    : { data: [], error: null }
  if (postsError) throw new Error(`listReportedPostsAdmin: ${postsError.message}`)
  const byId = new Map(posts.map((p) => [p.id, p]))
  const rows = page.rows.flatMap((p) => (byId.has(p.id) ? [byId.get(p.id)!] : []))
  return { items: await toAdminPostRows(supabase, rows), nextCursor: page.nextCursor }
}

/** A-FD-01 검색: 내용(ilike) 또는 작성자 닉네임. q가 비면 null(조건 없음) */
async function textOrAuthor(supabase: Supabase, q: string | undefined): Promise<string | null> {
  const t = adminQuery(q)
  if (!t) return null
  const pattern = containsPattern(t)
  const ids = await nicknameIds(supabase, 'profiles', pattern)
  return orOf([`body.ilike.${quoteFilterValue(pattern)}`, inList('user_id', ids)])
}

/** A-FD-01 게시물 탭: 전체 글(나만 보기 포함, isPrivate 표시) 최신순, ADMIN_PAGE개씩 커서. q = 작성자 또는 내용 */
export async function listPostsAdmin(opts: { q?: string; cursor?: string } = {}): Promise<Page<AdminPostRow>> {
  const supabase = await requireAdmin()
  const after = opts.cursor ? decodeCursor(opts.cursor) : null
  if (opts.cursor && !after) return { items: [], nextCursor: null }
  let query = supabase
    .from('posts')
    .select(ADMIN_POST_COLS)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(ADMIN_PAGE + 1)
  if (after) query = query.or(latestAfterFilter(after))
  const search = await textOrAuthor(supabase, opts.q)
  if (search) query = query.or(search)
  const { data, error } = await query
  if (error) throw new Error(`listPostsAdmin: ${error.message}`)
  const { rows, nextCursor } = toPage(data, ADMIN_PAGE, false)
  return { nextCursor, items: await toAdminPostRows(supabase, rows) }
}

type AdminPostSource = {
  id: string
  user_id: string
  photo_paths: string[]
  body: string
  is_private: boolean
  created_at: string
  cheer_count: number
  comment_count: number
  seed_season_id: string | null
  hidden_at: string | null
}
const ADMIN_POST_COLS =
  'id, user_id, photo_paths, body, is_private, created_at, cheer_count, comment_count, seed_season_id, hidden_at'

/** 게시물 행 → AdminPostRow(작성자 칩, 시즌 태그, 신고 수) */
async function toAdminPostRows(supabase: Supabase, rows: AdminPostSource[]): Promise<AdminPostRow[]> {
  if (rows.length === 0) return []
  const [chips, tag, reports] = await Promise.all([
    chipsFor(supabase, rows.map((r) => r.user_id)),
    seedTagger(supabase),
    supabase.from('reports').select('target_id').eq('target_type', 'post').in('target_id', rows.map((r) => r.id)),
  ])
  const reportCount = countBy(reports.data ?? [], (r) => r.target_id)
  return rows.map((r) => ({
    id: r.id,
    author: chipOf(chips, r.user_id),
    photoUrl: imageUrl(supabase, r.photo_paths[0])!,
    body: r.body,
    isPrivate: r.is_private,
    createdAt: r.created_at,
    cheerCount: r.cheer_count,
    commentCount: r.comment_count,
    seedTag: tag(r.seed_season_id, r.created_at),
    hiddenAt: r.hidden_at,
    reportCount: reportCount.get(r.id) ?? 0,
  }))
}

/** A-FD-01 댓글 탭: 전체 댓글 최신순, ADMIN_PAGE개씩 커서. q = 작성자 또는 내용 */
export async function listCommentsAdmin(opts: { q?: string; cursor?: string } = {}): Promise<Page<AdminCommentRow>> {
  const supabase = await requireAdmin()
  const after = opts.cursor ? decodeCursor(opts.cursor) : null
  if (opts.cursor && !after) return { items: [], nextCursor: null }
  let query = supabase
    .from('comments')
    .select('id, post_id, user_id, body, created_at')
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(ADMIN_PAGE + 1)
  if (after) query = query.or(latestAfterFilter(after))
  const search = await textOrAuthor(supabase, opts.q)
  if (search) query = query.or(search)
  const { data, error } = await query
  if (error) throw new Error(`listCommentsAdmin: ${error.message}`)
  const { rows, nextCursor } = toPage(data, ADMIN_PAGE, false)
  const chips = await chipsFor(supabase, rows.map((r) => r.user_id))
  return {
    nextCursor,
    items: rows.map((r) => ({
      id: r.id,
      postId: r.post_id,
      author: chipOf(chips, r.user_id),
      body: r.body,
      createdAt: r.created_at,
    })),
  }
}
