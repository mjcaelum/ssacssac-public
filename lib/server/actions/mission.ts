'use server'
import { revalidatePath } from 'next/cache'
import { fail, type FirstMissionPatch, type FirstMissionState, type Result } from '@/types/contracts'
import { firstMissionPatchSchema } from '@/lib/domain/schemas'
import { toFirstMission } from '@/lib/domain/mission'
import { userSession } from '../session'

/**
 * 홈 첫 미션 카드 상태 저장(본인 행). welcomeSeen·hidden·collapsed·celebrated만, completed는 못 바꾼다.
 * first_mission 열은 본인 update 권한이 없어 RPC set_first_mission(security definer, jsonb 합치기)으로 쓴다.
 * 축하 "좋아요" = { celebrated: true, hidden: true }, 설정 "첫 미션 다시 보기" = { hidden: false, collapsed: false }
 */
export async function setFirstMission(patch: FirstMissionPatch): Promise<Result<{ firstMission: FirstMissionState }>> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  const parsed = firstMissionPatchSchema.safeParse(patch)
  if (!parsed.success) return fail('INVALID_INPUT')
  const { data, error } = await s.supabase.rpc('set_first_mission', { patch: parsed.data })
  if (error) return fail('INVALID_INPUT')
  revalidatePath('/home')
  return { ok: true, firstMission: toFirstMission(data) }
}
