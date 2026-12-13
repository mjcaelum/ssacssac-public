'use server'
import { revalidatePath } from 'next/cache'
import { fail, type MissionId, type Result } from '@/types/contracts'
import { raisedCode } from '@/lib/domain/errors'
import { userSession } from '../session'
import { trackMission } from '../mission'

/** M-HM-04 받았어요: DB 함수 mark_received 한 트랜잭션(단계 received + 씨앗 식물 생성) */
export async function markReceived(): Promise<Result<{ plantId: string; missionDone?: MissionId }>> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  const missionDone = await trackMission(s.supabase, s.uid, 'registerPlant')
  const { data, error } = await s.supabase.rpc('mark_received')
  const raised = raisedCode(error, ['NOT_SHIPPED', 'NO_APPLICATION'])
  if (raised) return fail(raised)
  if (error) throw new Error(`markReceived: ${error.message}`)
  revalidatePath('/home')
  revalidatePath('/delivery')
  revalidatePath('/manage')
  return { ok: true, plantId: data, missionDone: await missionDone() }
}
