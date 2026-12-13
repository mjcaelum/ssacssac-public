import 'server-only'
import { chunk } from '@/lib/domain/collections'
import { deliveryPushMessage, isForwardStage } from '@/lib/domain/push'
import { sendPush } from '@/lib/integrations/fcm'
import { createAdminClient } from '@/lib/supabase/admin'
import type { Stage } from '@/types/contracts'

const CHUNK = 100 // .in() 목록이 URL 길이 한도를 넘지 않게 나눈다

/** (DB가 stage를 string으로 준다) before = 변경 전 { user_id, stage } 목록(실제로 바뀐 신청만). 앞으로 간 것 중 push_delivery가 켜진 사용자에게 보낸다. 던지지 않는다 */
export async function pushStageChange(before: { user_id: string | null; stage: string }[], to: Stage): Promise<void> {
  try {
    const message = deliveryPushMessage(to)
    if (!message) return
    const userIds = [...new Set(before.flatMap((b) => (b.user_id && isForwardStage(b.stage as Stage, to) ? [b.user_id] : [])))]
    if (userIds.length === 0) return

    const supabase = createAdminClient()
    const tokens: string[] = []
    for (const part of chunk(userIds, CHUNK)) {
      const { data, error } = await supabase
        .from('profiles')
        .select('push_tokens!inner(token)')
        .in('id', part)
        .eq('push_delivery', true)
      if (error) throw error
      for (const u of data) tokens.push(...u.push_tokens.map((t) => t.token))
    }
    if (tokens.length > 0) await sendPush(tokens, message)
  } catch (e) {
    console.error('pushStageChange 실패', e instanceof Error ? e.message : e)
  }
}
