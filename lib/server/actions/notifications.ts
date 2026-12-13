'use server'
// M-HM-06 알림. 목록은 무한 스크롤에서도 부르므로 'use server'. 본인 알림만(RLS notifications_read + user_id 조건).
import { revalidatePath } from 'next/cache'
import { fail, type NotificationItem, type Page, type Result, type Stage } from '@/types/contracts'
import { BODY_PREVIEW, FEED_PAGE } from '@/lib/domain/constants'
import { decodeCursor, latestAfterFilter, toPage } from '@/lib/domain/feed'
import { chipOf, chipsFor } from '../posts'
import { requireUser, userSession } from '../session'

/** 내 알림 최신순 20개씩. 홈 종 점(hasUnreadNotifications)은 read_at이 빈 알림이 있는지 */
export async function getNotifications(cursor?: string): Promise<Page<NotificationItem>> {
  const { supabase, uid } = await requireUser()
  const after = cursor ? decodeCursor(cursor) : null
  if (cursor && !after) return { items: [], nextCursor: null }
  let query = supabase
    .from('notifications')
    .select('id, type, actor_id, post_id, group_id, group_post_id, stage, read_at, created_at, comments(body), group_comments(body)')
    .eq('user_id', uid)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(FEED_PAGE + 1)
  if (after) query = query.or(latestAfterFilter(after))
  const { data, error } = await query
  if (error) throw new Error(`getNotifications: ${error.message}`)
  const { rows, nextCursor } = toPage(data, FEED_PAGE, false)
  const chips = await chipsFor(
    supabase,
    rows.flatMap((r) => (r.actor_id ? [r.actor_id] : [])),
  )
  return {
    nextCursor,
    items: rows.map((r) => ({
      id: r.id,
      type: r.type as NotificationItem['type'],
      actor: r.actor_id ? chipOf(chips, r.actor_id) : null,
      postId: r.post_id,
      groupId: r.group_id,
      groupPostId: r.group_post_id,
      commentPreview: (r.comments ?? r.group_comments)?.body.slice(0, BODY_PREVIEW) ?? null,
      stage: (r.stage as Stage | null) ?? null,
      read: r.read_at !== null,
      at: r.created_at,
    })),
  }
}

/** 알림 화면을 열면 내 안 읽은 알림을 모두 읽음으로 */
export async function markNotificationsRead(): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  const { error } = await s.supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('user_id', s.uid)
    .is('read_at', null)
  if (error) throw new Error(`markNotificationsRead: ${error.message}`)
  revalidatePath('/home')
  return { ok: true }
}
