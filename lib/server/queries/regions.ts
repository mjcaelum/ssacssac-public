import 'server-only'
import type { RegionOption } from '@/types/contracts'
import { createServerClient } from '@/lib/supabase/server'

/** 우리 동네 검색. 띄어쓴 낱말이 모두 "시도 시군구" 라벨(예: "서울 마포구")에 들어 있는 동네를 가나다순으로. 빈 검색어는 []. */
export async function searchRegions(q: string): Promise<RegionOption[]> {
  const words = q.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const supabase = await createServerClient()
  const { data } = await supabase.from('regions').select('code,sido,sigungu').order('sido').order('sigungu') // 256행
  return (data ?? [])
    .map((r) => ({ code: r.code, label: `${r.sido} ${r.sigungu}` }))
    .filter((r) => words.every((w) => r.label.includes(w)))
    .slice(0, 30)
}
