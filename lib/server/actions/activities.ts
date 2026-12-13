'use server'
// M-C-03 "신청하셨나요?" 팝업의 "신청했어요"(자기 신고, mj 결정 2026-11-28). 서울환경연합과 데이터로 잇지 않는다.
import { revalidatePath } from 'next/cache'
import { fail, type ActivityCard, type MyActivity, type Page, type Result } from '@/types/contracts'
import { ACTIVITY_COLS, toActivityCards } from '../groups'
import { FEED_PAGE } from '@/lib/domain/constants'
import { decodeDateCursor, encodeDateCursor, pageBy } from '@/lib/domain/feed'
import { isUuid } from '@/lib/domain/schemas'
import { failFrom } from '../errors'
import { imageUrl, requireUser, userSession } from '../session'

/**
 * "신청했어요": eco_participations에 남긴다(이미 신청했으면 그대로 ok). 시각은 DB가 정하고,
 * groupId는 내가 멤버인 모임일 때만 남는다(트리거). 모집이 끝난 활동은 ACTIVITY_CLOSED
 */
export async function markActivityApplied(activityId: string, groupId: string | null): Promise<Result<{ card: ActivityCard }>> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  const { supabase, uid } = s
  if (!isUuid(activityId) || (groupId !== null && !isUuid(groupId))) return fail('NOT_FOUND')
  const { data: activity } = await supabase.from('eco_activities').select(ACTIVITY_COLS).eq('id', activityId).maybeSingle()
  if (!activity) return fail('NOT_FOUND')
  // CSV로 먼저 확인된 행이면 applied_at만 채운다(RPC mark_activity_applied)
  const { error } = await supabase.rpc('mark_activity_applied', { aid: activityId, gid: groupId })
  if (error) return failFrom('markActivityApplied', error)
  const [card] = await toActivityCards(supabase, uid, [activity], groupId ?? undefined)
  revalidatePath('/activities')
  revalidatePath('/my')
  if (groupId) revalidatePath(`/groups/${groupId}`)
  return { ok: true, card }
}

/**
 * M-MY-01 환경활동 탭 20개씩(무한 스크롤): 내가 "신청했어요"라고 답했거나 확인된 활동.
 * 활동 날짜 최신순(상시 활동은 신청한 날, 서울 날짜), 같은 날은 활동 id 순(RPC my_activities, keyset).
 * done = 운영자가 참여를 확인함(confirmed_at), review = 검토중. 잘못된 커서는 빈 쪽
 */
export async function getMyActivities(cursor?: string | null): Promise<Page<MyActivity>> {
  const { supabase } = await requireUser()
  const after = cursor ? decodeDateCursor(cursor) : null
  if (cursor && !after) return { items: [], nextCursor: null }
  const { data, error } = await supabase.rpc('my_activities', {
    ...(after ? { p_after_on: after.d, p_after_id: after.i } : {}),
    p_limit: FEED_PAGE + 1,
  })
  if (error) throw new Error(`my_activities: ${error.message}`)
  const { rows, nextCursor } = pageBy(data, FEED_PAGE, (last) => encodeDateCursor({ d: last.sort_on, i: last.activity_id }))
  return {
    items: rows.map((r) => ({
      activity: { id: r.activity_id, title: r.title, imageUrl: imageUrl(supabase, r.image_path), startsOn: r.starts_on },
      status: r.confirmed_at ? 'done' : 'review',
    })),
    nextCursor,
  }
}
