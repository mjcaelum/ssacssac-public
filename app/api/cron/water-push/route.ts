import { NextResponse } from 'next/server'
import { cronRejection } from '@/lib/server/cron'
import { todaySeoul } from '@/lib/domain/dates'
import { waterPushBatches, type PushPlant, type PushUser } from '@/lib/domain/push'
import { effectiveInterval } from '@/lib/domain/watering'
import { sendPush } from '@/lib/integrations/fcm'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const PAGE = 500
const SLICE = 10

// Vercel Cron이 `Authorization: Bearer $CRON_SECRET`로 GET을 보낸다. 매일 08:00(서울) 물 줄 날인 식물이 있는 사용자에게 푸시.
export async function GET(request: Request) {
  const rejected = cronRejection(request)
  if (rejected) return rejected

  const today = todaySeoul()
  const supabase = createAdminClient()
  let read = 0
  let pushed = 0
  let lastId = ''

  // id 기준 keyset 페이지: 보낸 사용자가 필터에서 빠져도 건너뛰는 행이 없다
  for (;;) {
    let query = supabase
      .from('profiles')
      .select(
        'id, water_push_sent_on, push_tokens!inner(token), plants(nickname, water_interval_days, snoozed_to, started_on, plant_species(water_interval_days), watering_logs(watered_on))',
      )
      .eq('push_water', true)
      .or(`water_push_sent_on.is.null,water_push_sent_on.neq.${today}`)
      .order('watered_on', { referencedTable: 'plants.watering_logs', ascending: false })
      .limit(1, { referencedTable: 'plants.watering_logs' })
      .order('id')
      .limit(PAGE)
    if (lastId) query = query.gt('id', lastId)
    const { data, error } = await query
    if (error) return NextResponse.json({ error: error.message, users: read, pushed }, { status: 500 })
    if (data.length === 0) break
    lastId = data[data.length - 1].id
    read += data.length

    const users: PushUser[] = data.map((u) => ({
      userId: u.id,
      sentOn: u.water_push_sent_on,
      tokens: u.push_tokens.map((t) => t.token),
      plants: u.plants.flatMap((p): PushPlant[] => {
        try {
          return [{
            nickname: p.nickname,
            interval: effectiveInterval(p, p.plant_species),
            lastWateredOn: p.watering_logs[0]?.watered_on ?? null,
            snoozedTo: p.snoozed_to,
            startedOn: p.started_on,
          }]
        } catch {
          return [] // 간격 없는 식물 하나가 전체를 막지 않게 건너뛴다
        }
      }),
    }))

    const batches = waterPushBatches(users, today)
    for (let i = 0; i < batches.length; i += SLICE) {
      const results = await Promise.all(
        batches.slice(i, i + SLICE).map(async (b): Promise<number> => {
          try {
            // 먼저 오늘로 표시해 선점한다. 겹친 실행·재전달이 같은 사용자에게 두 번 보내지 않게 한다
            const { data: claimed, error: claimErr } = await supabase
              .from('profiles')
              .update({ water_push_sent_on: today })
              .eq('id', b.userId)
              .or(`water_push_sent_on.is.null,water_push_sent_on.neq.${today}`)
              .select('id')
            if (claimErr) {
              console.error('water-push: 선점 실패', b.userId, claimErr.message)
              return 0
            }
            if (!claimed?.length) return 0
            if ((await sendPush(b.tokens, b.message)).sent > 0) return 1
            // 하나도 못 보냈으면 표시를 되돌려 다음 실행이 다시 시도하게 한다
            const { error: undoErr } = await supabase.from('profiles').update({ water_push_sent_on: null }).eq('id', b.userId)
            if (undoErr) console.error('water-push: 표시 되돌리기 실패', b.userId, undoErr.message)
            return 0
          } catch (e) {
            console.error('water-push: 발송 실패', b.userId, e instanceof Error ? e.message : 'unknown')
            return 0
          }
        }),
      )
      pushed += results.reduce((a, b) => a + b, 0)
    }
    if (data.length < PAGE) break
  }

  return NextResponse.json({ date: today, users: read, pushed })
}
