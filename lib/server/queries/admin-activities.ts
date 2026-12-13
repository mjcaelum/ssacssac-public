import 'server-only'
// A-EV-01·02 환경활동·참여 확인 읽기(02-contracts 8장). 운영자 세션 + RLS(운영자 정책).
// profiles.phone은 운영자도 API로 못 읽게 열 권한을 막아 두었으므로(01-erd 4장) 참여자 번호만 service role로 읽는다.
import { notFound } from 'next/navigation'
import type { ActivityAdminRow, ActivityForm, ParticipantFilter, ParticipantList, ParticipantRow } from '@/types/contracts'
import { createAdminClient } from '@/lib/supabase/admin'
import { ADMIN_PAGE } from '@/lib/domain/constants'
import { countBy } from '@/lib/domain/collections'
import { decodeCursor, encodeCursor, keysetAfter, pageBy } from '@/lib/domain/feed'
import { formatPhone } from '@/lib/domain/phone'
import { isUuid, participantFilterSchema } from '@/lib/domain/schemas'
import { chipOf, chipsFor } from '../posts'
import { imageUrl, requireAdmin } from '../session'

/**
 * A-EV-01 목록: 전체(노출 안 함 포함), 최신 등록 순. 신청(자기 신고)·참여 확인·보여 주는 모임 수.
 * shortcut: 참여 행·모임 행을 전부 읽어 센다. 활동·참여가 수천 건을 넘으면 DB 함수로 센다
 */
export async function listActivitiesAdmin(): Promise<ActivityAdminRow[]> {
  const supabase = await requireAdmin()
  const [acts, parts, groups] = await Promise.all([
    supabase
      .from('eco_activities')
      .select('id, title, image_path, starts_on, recruit_start, recruit_end, visible')
      .order('created_at', { ascending: false }),
    supabase.from('eco_participations').select('activity_id, applied_at, confirmed_at'),
    supabase.from('groups').select('activity_id').eq('status', 'open').not('activity_id', 'is', null),
  ])
  if (acts.error) throw new Error(`listActivitiesAdmin: ${acts.error.message}`)
  // 신청 = "신청했어요"를 누른 사람만(CSV로만 확인된 행 제외, 사용자 화면 M-C-03과 같음)
  const applied = countBy(parts.data ?? [], (p) => (p.applied_at ? p.activity_id : null))
  const confirmed = countBy(parts.data ?? [], (p) => (p.confirmed_at ? p.activity_id : null))
  const shown = countBy(groups.data ?? [], (g) => g.activity_id)
  return acts.data.map((a) => ({
    id: a.id,
    title: a.title,
    imageUrl: imageUrl(supabase, a.image_path),
    startsOn: a.starts_on,
    recruitStart: a.recruit_start,
    recruitEnd: a.recruit_end,
    visible: a.visible,
    appliedCount: applied.get(a.id) ?? 0,
    confirmedCount: confirmed.get(a.id) ?? 0,
    groupCount: shown.get(a.id) ?? 0,
  }))
}

/** A-EV-01 수정 화면 값(/admin/activities/[id]). 없으면 notFound */
export async function getActivityAdmin(id: string): Promise<ActivityForm> {
  const supabase = await requireAdmin()
  if (!isUuid(id)) notFound()
  const { data: a } = await supabase.from('eco_activities').select('*').eq('id', id).maybeSingle()
  if (!a) notFound()
  return {
    id: a.id,
    title: a.title,
    intro: a.intro,
    imagePath: a.image_path,
    imageUrl: imageUrl(supabase, a.image_path),
    startsOn: a.starts_on,
    timeLabel: a.time_label,
    place: a.place,
    applyUrl: a.apply_url,
    recruitStart: a.recruit_start,
    recruitEnd: a.recruit_end,
    capacity: a.capacity,
    visible: a.visible,
  }
}

/**
 * A-EV-02 참여 확인: "신청했어요"라고 답한 사람(+ CSV로 확인된 사람), 행이 생긴 순 ADMIN_PAGE명씩.
 * filter pending = 확인 전, confirmed = 확인됨. counts는 필터와 관계없이 그 활동 전체
 */
export async function listParticipantsAdmin(activityId: string, filter: ParticipantFilter, cursor?: string): Promise<ParticipantList> {
  const supabase = await requireAdmin()
  if (!isUuid(activityId)) notFound()
  const f = participantFilterSchema.catch('all').parse(filter)
  const { data: activity } = await supabase.from('eco_activities').select('id, title').eq('id', activityId).maybeSingle()
  if (!activity) notFound()
  const after = cursor ? decodeCursor(cursor) : null

  const count = (confirmed?: boolean) => {
    let c = supabase.from('eco_participations').select('user_id', { count: 'exact', head: true }).eq('activity_id', activityId)
    if (confirmed !== undefined) c = confirmed ? c.not('confirmed_at', 'is', null) : c.is('confirmed_at', null)
    return c
  }
  let query = supabase
    .from('eco_participations')
    .select('user_id, applied_at, confirmed_at, confirm_method, created_at, groups(name)')
    .eq('activity_id', activityId)
    .order('created_at')
    .order('user_id')
    .limit(ADMIN_PAGE + 1)
  if (f === 'pending') query = query.is('confirmed_at', null)
  if (f === 'confirmed') query = query.not('confirmed_at', 'is', null)
  if (after) query = query.or(keysetAfter('created_at', 'user_id', 'asc', after))
  const appliedCount = supabase
    .from('eco_participations')
    .select('user_id', { count: 'exact', head: true })
    .eq('activity_id', activityId)
    .not('applied_at', 'is', null)
  const [res, all, pending, confirmed, applied] = await Promise.all([
    cursor && !after ? null : query,
    count(),
    count(false),
    count(true),
    appliedCount,
  ])
  if (res?.error) throw new Error(`listParticipantsAdmin: ${res.error.message}`)
  const page = pageBy(res?.data ?? [], ADMIN_PAGE, (last) => encodeCursor({ t: last.created_at, i: last.user_id }))
  const ids = page.rows.map((p) => p.user_id)
  const [chips, phones] = await Promise.all([
    chipsFor(supabase, ids),
    ids.length ? createAdminClient().from('profiles').select('id, phone').in('id', ids) : { data: [] },
  ])
  const phoneOf = new Map((phones.data ?? []).map((p) => [p.id, p.phone]))
  return {
    activity,
    counts: { all: all.count ?? 0, pending: pending.count ?? 0, confirmed: confirmed.count ?? 0, applied: applied.count ?? 0 },
    items: page.rows.map((p) => {
      const phone = phoneOf.get(p.user_id)
      return {
        user: chipOf(chips, p.user_id),
        phone: phone ? formatPhone(phone) : null,
        groupName: p.groups?.name ?? null,
        appliedAt: p.applied_at,
        confirmedAt: p.confirmed_at,
        confirmMethod: p.confirm_method as ParticipantRow['confirmMethod'],
      }
    }),
    nextCursor: page.nextCursor,
  }
}
