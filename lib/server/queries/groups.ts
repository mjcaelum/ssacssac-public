import 'server-only'
// 소모임 읽기(02-contracts 6-1, 서버 컴포넌트용). 목록 쪽 넘김(getGroups·getGroupPosts는 actions/groups, getGroupMembers는 actions/group-manage. 둘 다 'use server').
// 숨긴 모임은 RLS groups_read가 멤버·운영자 말고는 0행으로 돌려준다 → notFound.
import { notFound, redirect } from 'next/navigation'
import { cache } from 'react'
import type { ActivityCard, GroupComposeInit, GroupInfo, GroupManage, GroupDetail, GroupPostDetail } from '@/types/contracts'
import { todaySeoul, toSeoulDate } from '@/lib/domain/dates'
import { canCreateGroup } from '@/lib/domain/groups'
import { isUuid } from '@/lib/domain/schemas'
import { GROUP_POST_COLS, loadGroupDetail, openActivitiesQuery, toActivityCards, toGroupPostCards } from '../groups'
import { chipOf, chipsFor, commentOf } from '../posts'
import { imageUrl, requireUser } from '../session'


// 한 화면이 머리(getGroup)와 본문(getGroupPost·getGroupComposeInit)을 같이 읽으므로 렌더 한 번에 모임마다 한 번만 읽는다.
// 키는 id 문자열뿐이다. 서버 동작(actions/groups·group-manage·group-posts)은 이 함수를 쓰지 않는다.
const detailOrNotFound = cache(async (id: string) => {
  const { supabase, uid } = await requireUser()
  if (!isUuid(id)) notFound()
  const loaded = await loadGroupDetail(supabase, uid, id)
  if (!loaded) notFound()
  return { supabase, uid, ...loaded }
})

/** M-C-02 소모임 화면 머리 */
export async function getGroup(id: string): Promise<GroupDetail> {
  return (await detailOrNotFound(id)).detail
}

/** M-C-05 모임 만들기: 모임장인 운영 중 모임 < 2 */
export async function getGroupCreateInit(): Promise<{ canCreate: boolean }> {
  const { supabase, uid } = await requireUser()
  const { count } = await supabase
    .from('groups')
    .select('id', { count: 'exact', head: true })
    .eq('leader_id', uid)
    .eq('status', 'open')
  return { canCreate: canCreateGroup(count ?? 0) }
}

/**
 * M-C-04 글쓰기. 멤버가 아니면 모임 화면으로. 공지 게시판은 모임장에게만.
 * boardId = 화면의 ?board(없거나 못 고르는 게시판이면 자유게시판 = 첫 custom). edit = 내 글 수정
 */
export async function getGroupComposeInit(id: string, edit?: string, boardId?: string): Promise<GroupComposeInit> {
  const { supabase, uid, detail } = await detailOrNotFound(id)
  if (!detail.me.role) redirect(`/groups/${id}`)
  const boards = detail.boards.filter((b) => b.kind === 'custom' || detail.me.role === 'leader')
  let post: GroupComposeInit['post'] = null
  let selected = boards.find((b) => b.id === boardId)?.id
  if (edit) {
    if (!isUuid(edit)) notFound()
    const { data } = await supabase
      .from('group_posts')
      .select('board_id, body, photo_paths')
      .eq('id', edit)
      .eq('group_id', id)
      .eq('user_id', uid)
      .maybeSingle()
    if (!data) notFound()
    post = { body: data.body, photoPaths: data.photo_paths, photoUrls: data.photo_paths.map((p) => imageUrl(supabase, p)!) }
    selected = boards.find((b) => b.id === data.board_id)?.id ?? selected
  }
  return {
    groupName: detail.name,
    boards,
    selectedBoardId: selected ?? boards.find((b) => b.kind === 'custom')?.id ?? boards[0]?.id ?? '',
    post,
  }
}

/** M-C-09 모임 게시글 상세 + 댓글(오래된 순) */
export async function getGroupPost(postId: string): Promise<GroupPostDetail> {
  const { supabase, uid } = await requireUser()
  if (!isUuid(postId)) notFound()
  const { data: post } = await supabase.from('group_posts').select(GROUP_POST_COLS).eq('id', postId).maybeSingle()
  if (!post) notFound()
  const [loaded, { data: comments }] = await Promise.all([
    detailOrNotFound(post.group_id),
    supabase.from('group_comments').select('id, user_id, body, created_at').eq('post_id', postId).order('created_at').order('id'),
  ])
  const [[card], chips] = await Promise.all([
    toGroupPostCards(supabase, uid, [post], loaded.detail.boards),
    chipsFor(supabase, [uid, ...(comments ?? []).map((c) => c.user_id)]),
  ])
  const role = loaded.detail.me.role
  return {
    ...card,
    groupId: post.group_id,
    comments: (comments ?? []).map((c) => commentOf(c, chipOf(chips, c.user_id), uid)),
    viewer: chipOf(chips, uid),
    canComment: role !== null && loaded.detail.status === 'open',
    canDelete: post.user_id === uid || role === 'leader',
    viewerRole: role,
  }
}

/** M-C-08 모임 정보. 게시물 수는 지운 글 제외, 함께한 날 D+N(만든 날 D+0) */
export async function getGroupInfo(id: string): Promise<GroupInfo> {
  const { supabase, detail, leaderId, postCount, createdAt } = await detailOrNotFound(id)
  const chips = await chipsFor(supabase, [leaderId])
  return {
    group: detail,
    leader: chipOf(chips, leaderId),
    postCount,
    daysTogether: detail.daysTogether, // loadGroupDetail이 같은 만든 날·오늘로 계산한 값
    createdOn: toSeoulDate(createdAt),
  }
}

/** M-C-06 모임 관리(모임장만, 아니면 모임 화면으로). boardCount = 직접 만든 게시판 수 */
export async function getGroupManage(id: string): Promise<GroupManage> {
  const { detail, selectedActivity } = await detailOrNotFound(id)
  if (detail.me.role !== 'leader') redirect(`/groups/${id}`)
  return { group: detail, boardCount: detail.boards.filter((b) => b.kind === 'custom').length, selectedActivity }
}

/** M-C-06 환경활동 고르기: 노출 중이고 모집 중인 활동(모집 전 제외), 일시 가까운 순(상시는 뒤) */
export async function getSelectableActivities(): Promise<ActivityCard[]> {
  const { supabase, uid } = await requireUser()
  const { data, error } = await openActivitiesQuery(supabase, todaySeoul())
  if (error) throw new Error(`getSelectableActivities: ${error.message}`)
  return toActivityCards(supabase, uid, data)
}
