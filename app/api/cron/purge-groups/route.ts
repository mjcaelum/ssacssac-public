import { NextResponse } from 'next/server'
import { cronRejection } from '@/lib/server/cron'
import { createAdminClient } from '@/lib/supabase/admin'
import { BUCKET } from '@/lib/server/storage'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const CHUNK = 500

// Vercel Cron이 `Authorization: Bearer $CRON_SECRET`로 GET을 보낸다. 닫은 지 7일 지난 모임마다
// 커버·글 사진 파일을 먼저 지우고, 파일 삭제가 모두 성공한 모임만 행을 지운다(실패한 모임은 다음 실행이 다시 시도, QA V6 F1).
export async function GET(request: Request) {
  const rejected = cronRejection(request)
  if (rejected) return rejected

  const supabase = createAdminClient()
  const { data, error } = await supabase.rpc('closed_groups_due')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  let purged = 0
  let failed = 0
  let removed = 0
  for (const g of data ?? []) {
    const paths = [...new Set((g.paths ?? []).filter((p): p is string => !!p))]
    let ok = true
    for (let i = 0; i < paths.length && ok; i += CHUNK) {
      const { data: gone, error: rmError } = await supabase.storage.from(BUCKET).remove(paths.slice(i, i + CHUNK))
      if (rmError) {
        ok = false
        console.error('purge-groups: 파일 삭제 실패, 모임은 남기고 다음에 다시 시도', g.group_id, rmError.message)
      } else removed += gone?.length ?? 0
    }
    if (!ok) {
      failed++
      continue
    }
    const { error: delError } = await supabase.rpc('purge_closed_group', { gid: g.group_id })
    if (delError) {
      failed++
      console.error('purge-groups: 모임 삭제 실패', g.group_id, delError.message)
    } else purged++
  }

  return NextResponse.json({ groups: (data ?? []).length, purged, failed, removed })
}
