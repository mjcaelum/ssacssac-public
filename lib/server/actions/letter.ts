'use server'
import { revalidatePath } from 'next/cache'
import { fail, type Result } from '@/types/contracts'
import { letterCheckSchema } from '@/lib/domain/schemas'
import { letterCheckInRange } from '@/lib/domain/letter'
import { hasSeedPlant } from '../plants'
import { currentSeasonRow, userSession } from '../session'

/**
 * M-HM-05 싹싹레터 숙제 체크(LETTER-CHECK). 본인 것만, 진행 중 시즌의 그 주 할 일 한 줄을 켜거나 끈다. 멱등.
 * 쓸 수 있는 사람은 getLetter()가 null이 아닌 사람과 같다(진행 중 시즌 + 그 시즌 씨앗 식물).
 * 오류: UNAUTHENTICATED / NOT_FOUND(진행 중 시즌·씨앗 식물이 없음) / INVALID_INPUT(week 1~8 밖, 그 주 할 일 개수 밖)
 * 점수·알림·통계 없음. 운영자가 그 주 할 일을 바꾸면 DB 트리거가 그 주 체크를 모두 지운다.
 */
export async function setLetterCheck(week: number, itemIndex: number, checked: boolean): Promise<Result<{ checked: boolean }>> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  const parsed = letterCheckSchema.safeParse({ week, itemIndex, checked })
  if (!parsed.success) return fail('INVALID_INPUT')
  const season = await currentSeasonRow(s.supabase)
  if (!season) return fail('NOT_FOUND')
  const [seedPlant, { data: row }] = await Promise.all([
    hasSeedPlant(s.supabase, s.uid, season.id),
    s.supabase.from('season_weeks').select('guide_todos').eq('season_id', season.id).eq('week', week).maybeSingle(),
  ])
  if (!seedPlant) return fail('NOT_FOUND')
  if (!letterCheckInRange(week, itemIndex, row?.guide_todos.length ?? 0)) return fail('INVALID_INPUT')
  const key = { user_id: s.uid, season_id: season.id, week, item_index: itemIndex }
  const { error } = checked
    ? await s.supabase
        .from('letter_checks')
        .upsert(key, { onConflict: 'user_id,season_id,week,item_index', ignoreDuplicates: true })
    : await s.supabase
        .from('letter_checks')
        .delete()
        .eq('user_id', s.uid)
        .eq('season_id', season.id)
        .eq('week', week)
        .eq('item_index', itemIndex)
  // 42501: 그 사이 운영자가 할 일을 줄였거나 씨앗 식물을 지운 경우(RLS insert 조건)
  if (error?.code === '42501') return fail('INVALID_INPUT')
  if (error) throw new Error(`setLetterCheck: ${error.message}`)
  revalidatePath('/letter')
  return { ok: true, checked }
}
