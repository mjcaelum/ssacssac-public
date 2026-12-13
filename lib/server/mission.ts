import 'server-only'
import type { MissionId } from '@/types/contracts'
import { toFirstMission } from '@/lib/domain/mission'
import type { Supabase } from './session'

async function isDone(supabase: Supabase, uid: string, id: MissionId): Promise<boolean> {
  const { data } = await supabase.from('profiles').select('first_mission').eq('id', uid).maybeSingle()
  return toFirstMission(data?.first_mission).completed[id]
}

/**
 * 동작 전에 불러 두고, 성공 뒤 돌려받은 함수를 부르면 이번 호출로 처음 완료됐을 때만 id를 준다.
 * 완료 기록은 DB 트리거(마이그레이션 first_mission)가 한다. 이미 완료였으면 뒤에서 다시 읽지 않는다.
 */
export async function trackMission(supabase: Supabase, uid: string, id: MissionId): Promise<() => Promise<MissionId | undefined>> {
  const before = await isDone(supabase, uid, id)
  return async () => (!before && (await isDone(supabase, uid, id)) ? id : undefined)
}
