import 'server-only'
// M-C-03 환경활동 목록(02-contracts 6-1). 노출 중(visible) 활동만 RLS로 읽힌다.
import type { ActivityCard } from '@/types/contracts'
import { todaySeoul } from '@/lib/domain/dates'
import { isUuid } from '@/lib/domain/schemas'
import { ACTIVITY_COLS, openActivitiesQuery, toActivityCards } from '../groups'
import { requireUser } from '../session'

/**
 * open = 노출 중이고 모집 중(모집 시작 ≤ 오늘, 일시 가까운 순, 상시는 뒤), closed = 모집 끝(최근 끝난 순) (Claude 결정: 정렬). 모집 전은 어느 탭에도 없다.
 * groupId가 있으면 줄마다 "우리 모임 N명 참여 예정"(그 모임을 읽을 수 있을 때)
 */
export async function getActivities(tab: 'open' | 'closed', groupId?: string): Promise<ActivityCard[]> {
  const { supabase, uid } = await requireUser()
  const today = todaySeoul()
  const group = groupId && isUuid(groupId) ? groupId : undefined
  const { data, error } =
    tab === 'closed'
      ? await supabase
          .from('eco_activities')
          .select(ACTIVITY_COLS)
          .eq('visible', true)
          .lt('recruit_end', today)
          .order('recruit_end', { ascending: false })
      : await openActivitiesQuery(supabase, today)
  if (error) throw new Error(`getActivities: ${error.message}`)
  return toActivityCards(supabase, uid, data, group)
}
