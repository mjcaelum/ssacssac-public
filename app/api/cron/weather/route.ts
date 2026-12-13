import { NextResponse } from 'next/server'
import { cronRejection } from '@/lib/server/cron'
import { collectWeather, fetchGridTemps, groupByGrid } from '@/lib/integrations/kma'
import { todaySeoul } from '@/lib/domain/dates'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'
// 배포에서 60초로는 239격자를 다 못 받아 504가 났다(2026-11-24)
export const maxDuration = 300

// Vercel Cron이 `Authorization: Bearer $CRON_SECRET`로 GET을 보낸다. 하루 한 번(Hobby 한도), 격자 단위로 묶어 호출한다.
export async function GET(request: Request) {
  const rejected = cronRejection(request)
  if (rejected) return rejected

  const serviceKey = process.env.KMA_SERVICE_KEY
  if (!serviceKey) {
    return NextResponse.json({ error: '환경 변수 KMA_SERVICE_KEY가 없습니다. 공공데이터포털에서 단기예보 조회서비스 인증키를 발급받아 넣으세요.' }, { status: 500 })
  }

  const now = new Date()
  const today = todaySeoul(now)
  const kst = new Date(now.getTime() + 9 * 3_600_000)
  // 0200 발표 자료는 02:10 이후 조회 가능
  if (kst.getUTCHours() * 60 + kst.getUTCMinutes() < 2 * 60 + 10) {
    return NextResponse.json({ error: '오늘 0200 발표 자료가 아직 없습니다(02:10 이후 실행).' }, { status: 409 })
  }

  const supabase = createAdminClient()
  const { data: regions, error } = await supabase.from('regions').select('code,nx,ny')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const grids = groupByGrid(regions ?? [])
  const baseDate = today.replaceAll('-', '')
  const fetched_at = now.toISOString()
  const failures: { nx: number; ny: number; reason: string }[] = []
  let saved = 0
  // 묶음마다 저장한다: 중간에 시간 제한으로 끊겨도 받은 만큼은 남는다
  for (let i = 0; i < grids.length; i += 40) {
    const part = await collectWeather(grids.slice(i, i + 40), today, (nx, ny) =>
      // 하루 1번만 도니(Hobby cron) 시간 초과 같은 일시 실패는 한 번 더 부른다
      fetchGridTemps(serviceKey, baseDate, nx, ny).catch(() => fetchGridTemps(serviceKey, baseDate, nx, ny)))
    failures.push(...part.failures)
    if (part.rows.length > 0) {
      const { error: upErr } = await supabase
        .from('weather_daily')
        .upsert(part.rows.map((r) => ({ ...r, fetched_at })), { onConflict: 'region_code,date' })
      if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 })
      saved += part.rows.length
    }
    console.log(`[cron/weather] ${Math.min(i + 40, grids.length)}/${grids.length}격자, 저장 ${saved}행, 실패 ${failures.length}, ${Math.round((Date.now() - now.getTime()) / 1000)}초`)
  }
  if (failures.length > 0) console.error('[cron/weather] 실패 격자', JSON.stringify(failures.slice(0, 20)))

  const body = { date: today, grids: grids.length, saved, failedGrids: failures.length, failures: failures.slice(0, 20) }
  return NextResponse.json(body, { status: saved === 0 && grids.length > 0 ? 502 : 200 })
}
