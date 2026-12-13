import 'server-only'
// A-GR-01 소모임 관리 읽기(02-contracts 8장). 운영자 세션 + RLS(운영자 정책).
import type { AdminGroupRow, Page } from '@/types/contracts'
import { ADMIN_PAGE } from '@/lib/domain/constants'
import { countBy } from '@/lib/domain/collections'
import { containsPattern, decodeCursor, inList, latestAfterFilter, orOf, quoteFilterValue, toPage } from '@/lib/domain/feed'
import { closesAt } from '@/lib/domain/groups'
import { chipOf, chipsFor } from '../posts'
import { adminQuery, nicknameIds } from '../search'
import { requireAdmin } from '../session'

const empty = { items: [], nextCursor: null }
/**
 * A-GR-01 소모임 관리: tab open = 운영 중, closed = 닫힌 모임(7일 뒤 지워짐). 숨긴 모임도 나온다. 최신 만든 순, ADMIN_PAGE개씩.
 * q = 모임 이름 또는 모임장 닉네임. reportCount = 모임 신고 + 그 모임 글 신고(처리 여부와 관계없이 전부, Claude 결정)
 */
export async function listGroupsAdmin(opts: { tab: 'open' | 'closed'; q?: string; cursor?: string }): Promise<Page<AdminGroupRow>> {
  const supabase = await requireAdmin()
  const after = opts.cursor ? decodeCursor(opts.cursor) : null
  if (opts.cursor && !after) return empty
  let query = supabase
    .from('groups')
    .select('id, name, intro, leader_id, member_count, capacity, hidden_at, closed_at, created_at, plant_species(name)')
    .eq('status', opts.tab === 'closed' ? 'closed' : 'open')
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(ADMIN_PAGE + 1)
  if (after) query = query.or(latestAfterFilter(after))
  const q = adminQuery(opts.q)
  if (q) {
    const pattern = containsPattern(q)
    const ids = await nicknameIds(supabase, 'profiles', pattern)
    query = query.or(orOf([`name.ilike.${quoteFilterValue(pattern)}`, inList('leader_id', ids)]))
  }
  const { data, error } = await query
  if (error) throw new Error(`listGroupsAdmin: ${error.message}`)
  const { rows, nextCursor } = toPage(data, ADMIN_PAGE, false)
  const [chips, reports] = await Promise.all([
    chipsFor(supabase, rows.map((r) => r.leader_id)),
    rows.length ? supabase.from('reports').select('group_id').in('group_id', rows.map((r) => r.id)) : { data: [] },
  ])
  const reportCount = countBy(reports.data ?? [], (r) => r.group_id)
  return {
    nextCursor,
    items: rows.map((g) => ({
      id: g.id,
      name: g.name,
      speciesName: g.plant_species?.name ?? '',
      intro: g.intro,
      leader: chipOf(chips, g.leader_id),
      memberCount: g.member_count,
      capacity: g.capacity,
      hiddenAt: g.hidden_at,
      reportCount: reportCount.get(g.id) ?? 0,
      closesAt: closesAt(g.closed_at),
    })),
  }
}
