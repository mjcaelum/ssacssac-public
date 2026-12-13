import 'server-only'
// 소모임·환경활동 읽기 공통(queries/groups·actions/groups·group-manage·group-posts·activities가 같이 쓴다). 사용자 세션 + RLS로 읽는다.
import type { Json } from '@/types/db'
import type { ActivityCard, CoverCrop, GroupBoard, GroupCard, GroupDetail, GroupPostCard } from '@/types/contracts'
import { GROUP_GOING_AVATARS } from '@/lib/domain/constants'
import { todaySeoul, toSeoulDate } from '@/lib/domain/dates'
import { activitySubline, closesAt, daysTogether, isActivityOpen } from '@/lib/domain/groups'
import { chipOf, chipsFor } from './posts'
import { imageUrl, type Supabase } from './session'

export const ACTIVITY_COLS = 'id, title, image_path, starts_on, time_label, place, apply_url, recruit_start, recruit_end, capacity, visible'
type ActivityRow = {
  id: string
  title: string
  image_path: string | null
  starts_on: string | null
  time_label: string | null
  place: string | null
  apply_url: string
  recruit_start: string
  recruit_end: string | null
  capacity: number | null
  visible: boolean
}

/**
 * 노출 중이고 모집 중인 활동(모집 시작 ≤ 오늘, 모집 끝이 없거나 오늘 이후), 일시 가까운 순(상시는 뒤) → 최근 등록 순.
 * M-C-03 open 탭과 M-C-06 환경활동 고르기가 같이 쓴다. 모집 전 활동은 보이지 않는다(mj 결정 D22)
 */
export function openActivitiesQuery(supabase: Supabase, today: string) {
  return supabase
    .from('eco_activities')
    .select(ACTIVITY_COLS)
    .eq('visible', true)
    .lte('recruit_start', today)
    .or(`recruit_end.is.null,recruit_end.gte.${today}`)
    .order('starts_on', { nullsFirst: false })
    .order('created_at', { ascending: false })
}

/** 게시판 행 → GroupBoard */
export function toBoard(b: { id: string; name: string; kind: string; is_greeting: boolean }, postCount: number): GroupBoard {
  return { id: b.id, name: b.name, kind: b.kind as GroupBoard['kind'], isGreeting: b.is_greeting, postCount }
}

/** 활동 행 → ActivityCard. groupId가 있으면 "우리 모임 N명 참여 예정"(그 모임을 읽을 수 있을 때) */
export async function toActivityCards(
  supabase: Supabase,
  uid: string,
  rows: ActivityRow[],
  groupId?: string,
): Promise<ActivityCard[]> {
  if (rows.length === 0) return []
  const ids = rows.map((r) => r.id)
  const [counts, mine, going] = await Promise.all([
    supabase.rpc('activity_applied_counts', { ids }),
    supabase.from('eco_participations').select('activity_id').eq('user_id', uid).in('activity_id', ids),
    groupId
      ? Promise.all(ids.map((id) => supabase.rpc('activity_going_count', { p_activity_id: id, p_group_id: groupId })))
      : null,
  ])
  if (counts.error) throw new Error(`activity_applied_counts: ${counts.error.message}`)
  const countOf = new Map(counts.data.map((c) => [c.activity_id, c.applied_count]))
  const mineSet = new Set((mine.data ?? []).map((m) => m.activity_id))
  const goingRows = going?.map((g) => g.data?.[0] ?? { going_count: 0, sample_user_ids: null }) ?? null
  const chips = await chipsFor(supabase, goingRows?.flatMap((g) => g.sample_user_ids ?? []) ?? [])
  const today = todaySeoul()
  return rows.map((r, i) => ({
    id: r.id,
    title: r.title,
    imageUrl: imageUrl(supabase, r.image_path),
    startsOn: r.starts_on,
    timeLabel: r.time_label,
    place: r.place,
    applyUrl: r.apply_url,
    appliedCount: countOf.get(r.id) ?? 0,
    capacity: r.capacity,
    appliedByMe: mineSet.has(r.id),
    goingInGroup: goingRows
      ? {
          count: goingRows[i].going_count,
          avatars: (goingRows[i].sample_user_ids ?? []).slice(0, GROUP_GOING_AVATARS).map((u) => chipOf(chips, u)),
        }
      : null,
    isOpen: isActivityOpen({ visible: r.visible, recruitStart: r.recruit_start, recruitEnd: r.recruit_end }, today),
  }))
}

/** 소모임 화면 머리 정보. 없거나 숨긴 모임(멤버·운영자 아님)이면 null */
export async function loadGroupDetail(supabase: Supabase, uid: string, id: string) {
  const { data: g } = await supabase
    .from('groups')
    .select(
      'id, name, intro, cover_path, cover_crop, species_id, capacity, leader_id, activity_id, member_count, post_count, status, closed_at, created_at, plant_species(name, image_path)',
    )
    .eq('id', id)
    .maybeSingle()
  if (!g) return null
  const [member, ban, species, boards, activity] = await Promise.all([
    supabase.from('group_members').select('user_id').eq('group_id', id).eq('user_id', uid).maybeSingle(),
    supabase.from('group_bans').select('user_id').eq('group_id', id).eq('user_id', uid).maybeSingle(),
    supabase.from('plants').select('id', { count: 'exact', head: true }).eq('user_id', uid).eq('species_id', g.species_id),
    supabase.from('group_boards').select('id, name, kind, is_greeting').eq('group_id', id).order('sort_order').order('id'),
    g.activity_id ? supabase.from('eco_activities').select(ACTIVITY_COLS).eq('id', g.activity_id).maybeSingle() : null,
  ])
  const [cards, postCounts] = await Promise.all([
    activity?.data ? toActivityCards(supabase, uid, [activity.data], id) : [],
    // 게시판은 최대 5개라 게시판마다 개수만 센다
    Promise.all(
      (boards.data ?? []).map((b) =>
        supabase.from('group_posts').select('id', { count: 'exact', head: true }).eq('board_id', b.id),
      ),
    ),
  ])
  const role = g.leader_id === uid ? 'leader' : member.data ? 'member' : null
  const detail: GroupDetail = {
    id: g.id,
    name: g.name,
    intro: g.intro,
    coverUrl: imageUrl(supabase, g.cover_path)!,
    coverPath: g.cover_path,
    coverCrop: g.cover_crop as CoverCrop | null, // check 제약이 { x, y, size } 모양을 보장
    species: { id: g.species_id, name: g.plant_species?.name ?? '', imageUrl: imageUrl(supabase, g.plant_species?.image_path ?? null) },
    memberCount: g.member_count,
    capacity: g.capacity,
    daysTogether: daysTogether(toSeoulDate(g.created_at), todaySeoul()),
    status: g.status as GroupDetail['status'],
    closesAt: closesAt(g.closed_at),
    me: { role, hasSpecies: (species.count ?? 0) > 0, banned: ban.data !== null },
    boards: (boards.data ?? []).map((b, i) => toBoard(b, postCounts[i].count ?? 0)),
    activity: cards[0]?.isOpen ? cards[0] : null, // 끝났거나 내린 활동은 화면에서 숨긴다(값은 남김)
  }
  return { detail, leaderId: g.leader_id, postCount: g.post_count, createdAt: g.created_at, selectedActivity: cards[0] ?? null }
}

export const GROUP_POST_COLS = 'id, group_id, board_id, user_id, body, photo_paths, cheer_count, comment_count, created_at, edited_at'
export type GroupPostRow = {
  id: string
  group_id: string
  board_id: string | null
  user_id: string
  body: string
  photo_paths: string[]
  cheer_count: number
  comment_count: number
  created_at: string
  edited_at: string | null
}

/** 모임 글 행 → GroupPostCard. boards = 그 모임 게시판(이름·공지 판정) */
export async function toGroupPostCards(
  supabase: Supabase,
  uid: string,
  rows: GroupPostRow[],
  boards: GroupBoard[],
): Promise<GroupPostCard[]> {
  if (rows.length === 0) return []
  const [chips, cheers] = await Promise.all([
    chipsFor(supabase, rows.map((r) => r.user_id)),
    supabase.from('group_post_cheers').select('post_id').eq('user_id', uid).in('post_id', rows.map((r) => r.id)),
  ])
  const cheered = new Set((cheers.data ?? []).map((c) => c.post_id))
  const boardOf = new Map(boards.map((b) => [b.id, b]))
  return rows.map((r) => {
    const b = r.board_id ? boardOf.get(r.board_id) : undefined
    return {
      id: r.id,
      author: chipOf(chips, r.user_id),
      boardName: b?.name ?? null,
      isNotice: b?.kind === 'notice',
      body: r.body,
      photoUrls: r.photo_paths.map((p) => imageUrl(supabase, p)!),
      cheerCount: r.cheer_count,
      commentCount: r.comment_count,
      cheeredByMe: cheered.has(r.id),
      createdAt: r.created_at,
      edited: r.edited_at !== null,
      isMine: r.user_id === uid,
    }
  })
}

export type GroupCardRow = {
  id: string
  name: string
  intro: string
  cover_path: string
  cover_crop: Json | null
  species_name: string
  member_count: number
  capacity: number
  activity_id: string | null
  sort_at: string
  new_count: number
  status: string
}

/** 모임 행 → GroupCard(M-C-01·홈 내 소모임). subline = 고른 활동이 진행 중이면 "이름 · M월 D일" */
export async function toGroupCards(supabase: Supabase, rows: GroupCardRow[]): Promise<GroupCard[]> {
  const ids = [...new Set(rows.flatMap((r) => (r.activity_id ? [r.activity_id] : [])))]
  const { data: acts } = ids.length
    ? await supabase.from('eco_activities').select('id, title, starts_on, recruit_start, recruit_end, visible').in('id', ids)
    : { data: [] }
  const today = todaySeoul()
  const subs = new Map(
    (acts ?? [])
      .filter((a) => isActivityOpen({ visible: a.visible, recruitStart: a.recruit_start, recruitEnd: a.recruit_end }, today))
      .map((a) => [a.id, activitySubline({ title: a.title, startsOn: a.starts_on })]),
  )
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    intro: r.intro,
    coverUrl: imageUrl(supabase, r.cover_path)!,
    coverCrop: r.cover_crop as CoverCrop | null,
    speciesName: r.species_name,
    memberCount: r.member_count,
    capacity: r.capacity,
    newPostCount: r.new_count,
    closed: r.status === 'closed',
    subline: (r.activity_id && subs.get(r.activity_id)) || null,
  }))
}
