'use server'
// 소모임 목록·가입·나가기(02-contracts 6-1). 모임장 관리·게시판은 group-manage, 글·응원·댓글은 group-posts.
// 사용자 세션 + RLS로 쓰고, 규칙은 DB(RPC·트리거)가 한 번 더 막는다(마이그레이션 20261128000000_groups). DB 오류 메시지 = 오류 코드(dbErrorCode).
import { revalidatePath } from 'next/cache'
import { fail, type GroupCard, type GroupCreateInput, type GroupPostCard, type Page, type Result } from '@/types/contracts'
import { FEED_PAGE } from '@/lib/domain/constants'
import { decodeCursor, encodeCursor, keysetAfter, latestAfterFilter, pageBy } from '@/lib/domain/feed'
import { mergePinnedNotices } from '@/lib/domain/groups'
import { groupCreateSchema, isUuid } from '@/lib/domain/schemas'
import { isOwnPath } from '@/lib/domain/storage-paths'
import { failFrom } from '../errors'
import { GROUP_POST_COLS, toBoard, toGroupCards, toGroupPostCards, type GroupCardRow, type GroupPostRow } from '../groups'
import { revalidateGroup } from '../revalidate'
import { requireUser, userSession } from '../session'

const emptyPage = { items: [], nextCursor: null }

// ── M-C-01 목록 ──

/**
 * M-C-01 소모임 탭 20개씩. mine = 내가 멤버인 모임(모임장 포함, 닫힌 모임도 7일간), all = 숨기지 않은 운영 중 모임.
 * 둘 다 최근 글 순(없으면 만든 시각). newPostCount는 mine에서만(all은 0).
 */
export async function getGroups(tab: 'mine' | 'all', cursor?: string): Promise<Page<GroupCard>> {
  const { supabase } = await requireUser()
  const after = cursor ? decodeCursor(cursor) : null
  if (cursor && !after) return emptyPage

  let rows: GroupCardRow[]
  if (tab === 'mine') {
    const { data, error } = await supabase.rpc('my_groups', {
      p_limit: FEED_PAGE + 1,
      ...(after ? { p_after_at: after.t, p_after_id: after.i } : {}),
    })
    if (error) throw new Error(`my_groups: ${error.message}`)
    rows = data
  } else {
    let query = supabase
      .from('groups')
      .select('id, name, intro, cover_path, cover_crop, member_count, capacity, activity_id, sort_at, plant_species(name)')
      .eq('status', 'open')
      .is('hidden_at', null)
      .order('sort_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(FEED_PAGE + 1)
    if (after) query = query.or(keysetAfter('sort_at', 'id', 'desc', after))
    const { data, error } = await query
    if (error) throw new Error(`getGroups: ${error.message}`)
    rows = data.map((g) => ({ ...g, species_name: g.plant_species?.name ?? '', new_count: 0, status: 'open' }))
  }
  const page = pageBy(rows, FEED_PAGE, (last) => encodeCursor({ t: last.sort_at, i: last.id }))
  return { items: await toGroupCards(supabase, page.rows), nextCursor: page.nextCursor }
}

// ── M-C-02 게시판 글 목록 ──

/**
 * M-C-02 게시글 20개씩 최신순. boardId null = 전체: 최신 공지 20개를 첫 쪽 맨 위에 고정하고, 아래 목록(모든 쪽)에서는 그 20개만 뺀다.
 * 그보다 오래된 공지는 제자리에 나온다(QA V6 F4). shortcut: 고정한 공지를 뺀 만큼 한 쪽이 20개보다 적을 수 있다.
 */
export async function getGroupPosts(id: string, boardId: string | null, cursor?: string): Promise<Page<GroupPostCard>> {
  const { supabase, uid } = await requireUser()
  if (!isUuid(id) || (boardId !== null && !isUuid(boardId))) return emptyPage
  const after = cursor ? decodeCursor(cursor) : null
  if (cursor && !after) return emptyPage
  const { data: boards } = await supabase.from('group_boards').select('id, name, kind, is_greeting').eq('group_id', id)
  if (!boards) return emptyPage
  const notice = boards.find((b) => b.kind === 'notice')

  let query = supabase
    .from('group_posts')
    .select(GROUP_POST_COLS)
    .eq('group_id', id)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(FEED_PAGE + 1)
  if (boardId) query = query.eq('board_id', boardId)
  if (after) query = query.or(latestAfterFilter(after))
  const pinned =
    !boardId && notice
      ? supabase
          .from('group_posts')
          .select(GROUP_POST_COLS)
          .eq('board_id', notice.id)
          .order('created_at', { ascending: false })
          .limit(FEED_PAGE)
      : null
  const [res, top] = await Promise.all([query, pinned])
  if (res.error) throw new Error(`getGroupPosts: ${res.error.message}`)
  // 커서는 고정 공지를 합치기 전 쪽으로 만든다
  const page = pageBy(res.data as GroupPostRow[], FEED_PAGE, (last) => encodeCursor({ t: last.created_at, i: last.id }))
  const rows = mergePinnedNotices(page.rows, (top?.data ?? []) as GroupPostRow[], { boardId, hasNotice: !!notice, firstPage: !after })
  return {
    items: await toGroupPostCards(supabase, uid, rows, boards.map((b) => toBoard(b, 0))),
    nextCursor: page.nextCursor,
  }
}

/** M-C-02 화면을 열 때: 멤버면 last_seen_at = now(홈 "새 글 N" 리셋). 멤버가 아니면 아무것도 안 함 */
export async function touchGroup(id: string): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(id)) return fail('NOT_FOUND')
  const { error } = await s.supabase.rpc('touch_group', { gid: id })
  if (error) return failFrom('touch_group', error)
  revalidatePath('/home')
  return { ok: true }
}

// ── M-C-05 만들기 · M-C-02 가입·나가기 ──

/** M-C-05 모임 만들기: 모임 + 모임장 멤버 + 게시판(공지·자유게시판·가입인사)을 RPC 한 번에 */
export async function createGroup(input: GroupCreateInput): Promise<Result<{ id: string }>> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  const parsed = groupCreateSchema.safeParse(input)
  if (!parsed.success || !isOwnPath(parsed.data.coverPath, s.uid, 'groups')) return fail('INVALID_INPUT')
  const v = parsed.data
  const { data, error } = await s.supabase.rpc('create_group', {
    p_name: v.name,
    p_intro: v.intro,
    p_cover_path: v.coverPath,
    p_species_id: v.speciesId,
    p_capacity: v.capacity,
    p_cover_crop: v.coverCrop ?? undefined, // null이면 인자를 빼서 DB 기본값(null)
  })
  if (error) return failFrom('create_group', error)
  revalidateGroup(data)
  return { ok: true, id: data }
}

/** M-C-02 가입하기(승인 없음). 이미 멤버면 그대로 ok. 오류 GROUP_FULL·SPECIES_REQUIRED·GROUP_CLOSED·GROUP_BANNED */
export async function joinGroup(id: string): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(id)) return fail('NOT_FOUND')
  const { error } = await s.supabase.rpc('join_group', { gid: id })
  if (error) return failFrom('join_group', error)
  revalidateGroup(id)
  return { ok: true }
}

/** M-C-02 모임 나가기. 모임장은 LEADER_CANNOT_LEAVE. 내 글·댓글은 남는다 */
export async function leaveGroup(id: string): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(id)) return fail('NOT_FOUND')
  const { error } = await s.supabase.rpc('leave_group', { gid: id })
  if (error) return failFrom('leave_group', error)
  revalidateGroup(id)
  return { ok: true }
}
