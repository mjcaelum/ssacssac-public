'use server'
// 모임장 관리(M-C-06)와 게시판 관리. 사용자 세션 + RLS로 쓰고 DB(RPC·트리거)가 한 번 더 막는다. DB 오류 메시지 = 오류 코드(dbErrorCode).
import { revalidatePath } from 'next/cache'
import { fail, type ErrorCode, type GroupMemberRow, type GroupUpdateInput, type Page, type Result } from '@/types/contracts'
import { FEED_PAGE } from '@/lib/domain/constants'
import { decodeCursor, encodeCursor, keysetAfter, pageBy } from '@/lib/domain/feed'
import { boardNameSchema, groupUpdateSchema, isUuid } from '@/lib/domain/schemas'
import { isOwnPath } from '@/lib/domain/storage-paths'
import { failFrom } from '../errors'
import { chipOf, chipsFor } from '../posts'
import { revalidateGroup } from '../revalidate'
import { removeOwnFiles } from '../storage'
import { requireUser, userSession, type Supabase } from '../session'

const emptyPage = { items: [], nextCursor: null }

// ── M-C-06 모임 관리(모임장) ──

/** 정보 수정(식물은 못 바꿈). 정원은 지금 멤버 수 이상(CAPACITY_TOO_SMALL). 커버를 바꾸면 예전 커버 파일을 지운다 */
export async function updateGroup(id: string, input: GroupUpdateInput): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(id)) return fail('NOT_FOUND')
  const parsed = groupUpdateSchema.safeParse(input)
  if (!parsed.success) return fail('INVALID_INPUT')
  const v = parsed.data
  const { data: g } = await s.supabase.from('groups').select('leader_id, cover_path').eq('id', id).maybeSingle()
  if (!g) return fail('NOT_FOUND')
  if (g.leader_id !== s.uid) return fail('LEADER_ONLY')
  if (v.coverPath !== g.cover_path && !isOwnPath(v.coverPath, s.uid, 'groups')) return fail('INVALID_INPUT')
  const { error } = await s.supabase
    .from('groups')
    .update({ name: v.name, intro: v.intro, cover_path: v.coverPath, cover_crop: v.coverCrop, capacity: v.capacity })
    .eq('id', id)
  if (error) return failFrom('updateGroup', error)
  // 예전 커버는 그때 모임장(넘겨받기 전일 수 있음)의 users/{uid}/groups/ 경로
  if (v.coverPath !== g.cover_path) await removeOwnFiles(g.cover_path.split('/')[1] ?? '', 'groups', [g.cover_path])
  revalidateGroup(id)
  return { ok: true }
}

/** 멤버 내보내기: 다시 가입 못 함(group_bans). 내보낸 사람의 글·댓글은 남는다 */
export async function removeMember(id: string, userId: string): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(id) || !isUuid(userId)) return fail('NOT_FOUND')
  const { error } = await s.supabase.rpc('remove_member', { gid: id, uid: userId })
  if (error) return failFrom('remove_member', error)
  revalidateGroup(id)
  revalidatePath(`/groups/${id}/manage/members`)
  return { ok: true }
}

/** 모임장 넘기기: 받는 사람에게 알림 group_leader. 받는 사람이 이미 모임장 2개면 GROUP_LIMIT */
export async function transferLeader(id: string, userId: string): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(id) || !isUuid(userId)) return fail('NOT_FOUND')
  const { error } = await s.supabase.rpc('transfer_leader', { gid: id, uid: userId })
  if (error) return failFrom('transfer_leader', error)
  revalidateGroup(id)
  revalidatePath(`/groups/${id}/manage`)
  return { ok: true }
}

/** 모임 닫기: 새 글·가입이 막히고 7일 뒤 purge_closed_groups가 지운다. 멤버에게 알림 group_closed */
export async function closeGroup(id: string): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(id)) return fail('NOT_FOUND')
  const { error } = await s.supabase.rpc('close_group', { gid: id })
  if (error) return failFrom('close_group', error)
  revalidateGroup(id)
  return { ok: true }
}

/** 환경활동 고르기. null = "모임에 보여 주지 않기". 진행 중 활동만(ACTIVITY_CLOSED) */
export async function setGroupActivity(id: string, activityId: string | null): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(id) || (activityId !== null && !isUuid(activityId))) return fail('NOT_FOUND')
  const blocked = await ledOpenGroup(s, id)
  if (blocked) return fail(blocked)
  const { error } = await s.supabase.from('groups').update({ activity_id: activityId }).eq('id', id)
  if (error) return failFrom('setGroupActivity', error)
  revalidateGroup(id)
  return { ok: true }
}

/** 멤버 목록: 모임장 맨 위(첫 쪽), 나머지는 가입한 순 20명씩. 모임장이 아니면 빈 쪽 */
export async function getGroupMembers(id: string, cursor?: string): Promise<Page<GroupMemberRow>> {
  const { supabase, uid } = await requireUser()
  if (!isUuid(id)) return emptyPage
  const after = cursor ? decodeCursor(cursor) : null
  if (cursor && !after) return emptyPage
  const { data: g } = await supabase.from('groups').select('leader_id').eq('id', id).maybeSingle()
  if (!g || g.leader_id !== uid) return emptyPage
  let query = supabase
    .from('group_members')
    .select('user_id, joined_at')
    .eq('group_id', id)
    .neq('user_id', g.leader_id)
    .order('joined_at')
    .order('user_id')
    .limit(FEED_PAGE + 1)
  if (after) query = query.or(keysetAfter('joined_at', 'user_id', 'asc', after))
  const [res, leader] = await Promise.all([
    query,
    after ? null : supabase.from('group_members').select('user_id, joined_at').eq('group_id', id).eq('user_id', g.leader_id).maybeSingle(),
  ])
  if (res.error) throw new Error(`getGroupMembers: ${res.error.message}`)
  const page = pageBy(res.data, FEED_PAGE, (last) => encodeCursor({ t: last.joined_at, i: last.user_id }))
  const rows = [
    ...(leader?.data ? [{ ...leader.data, role: 'leader' as const }] : []),
    ...page.rows.map((m) => ({ ...m, role: 'member' as const })),
  ]
  const chips = await chipsFor(supabase, rows.map((r) => r.user_id))
  return {
    items: rows.map((r) => ({ user: chipOf(chips, r.user_id), role: r.role, joinedAt: r.joined_at })),
    nextCursor: page.nextCursor,
  }
}

// ── 게시판 관리 ──

/** 모임장·열린 모임 확인(게시판 동작 공통) */
async function ledOpenGroup(s: { supabase: Supabase; uid: string }, groupId: string): Promise<ErrorCode | null> {
  const { data: g } = await s.supabase.from('groups').select('leader_id, status').eq('id', groupId).maybeSingle()
  if (!g) return 'NOT_FOUND'
  if (g.leader_id !== s.uid) return 'LEADER_ONLY'
  return g.status === 'open' ? null : 'GROUP_CLOSED'
}

/** 게시판 추가(직접 만드는 게시판 최대 4개, BOARD_LIMIT). 이름 2~10자 */
export async function createBoard(id: string, name: string): Promise<Result<{ boardId: string }>> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(id)) return fail('NOT_FOUND')
  const parsed = boardNameSchema.safeParse(name)
  if (!parsed.success) return fail('INVALID_INPUT')
  const blocked = await ledOpenGroup(s, id)
  if (blocked) return fail(blocked)
  const boardId = crypto.randomUUID()
  const { error } = await s.supabase.from('group_boards').insert({ id: boardId, group_id: id, name: parsed.data, kind: 'custom' }) // sort_order는 트리거가 맨 끝으로
  if (error) return failFrom('createBoard', error)
  revalidateGroup(id)
  return { ok: true, boardId }
}

async function customBoard(
  s: { supabase: Supabase; uid: string },
  boardId: string,
): Promise<{ code: ErrorCode; groupId?: never } | { code: null; groupId: string }> {
  const { data: b } = await s.supabase.from('group_boards').select('group_id, kind').eq('id', boardId).maybeSingle()
  if (!b) return { code: 'NOT_FOUND' }
  if (b.kind !== 'custom') return { code: 'BOARD_LOCKED' }
  const blocked = await ledOpenGroup(s, b.group_id)
  return blocked ? { code: blocked } : { code: null, groupId: b.group_id }
}

/** 게시판 이름 바꾸기. 공지는 BOARD_LOCKED */
export async function renameBoard(boardId: string, name: string): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(boardId)) return fail('NOT_FOUND')
  const parsed = boardNameSchema.safeParse(name)
  if (!parsed.success) return fail('INVALID_INPUT')
  const b = await customBoard(s, boardId)
  if (b.code) return fail(b.code)
  const { error } = await s.supabase.from('group_boards').update({ name: parsed.data }).eq('id', boardId)
  if (error) return failFrom('renameBoard', error)
  revalidateGroup(b.groupId)
  return { ok: true }
}

/** 게시판 지우기. 그 글은 "전체"에만 남는다(board_id null). 공지는 BOARD_LOCKED */
export async function deleteBoard(boardId: string): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(boardId)) return fail('NOT_FOUND')
  const b = await customBoard(s, boardId)
  if (b.code) return fail(b.code)
  const { error } = await s.supabase.from('group_boards').delete().eq('id', boardId)
  if (error) return failFrom('deleteBoard', error)
  revalidateGroup(b.groupId)
  return { ok: true }
}
