import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'
import { loginRedirect } from '@/lib/domain/login'
import type { Supabase } from './session'

/**
 * 로그인 뒤 공통 처리(카카오 콜백·개발용 로그인). 전화번호는 카카오에서 받지 않는다(mj 결정 2026-11-25).
 * M-LG-04에서 저장해 둔 이름·번호가 있으면 진행 중 시즌 명단에서 다시 찾는다(명단이 나중에 올라온 경우).
 * 신청 입력 열은 사용자 세션으로 못 읽으므로 service role로 읽는다. 매칭이 실패해도 로그인은 막지 않는다.
 */
export async function finishLogin(supabase: Supabase, uid: string, next: string | null): Promise<string> {
  const admin = createAdminClient()
  let newlyMatched = false
  try {
    const { data, error } = await admin.rpc('match_application', { uid })
    if (error) throw error
    newlyMatched = data === 'LINKED'
  } catch (e) {
    // 이름·번호는 남기지 않는다
    console.error('[login] 신청 명단 매칭을 건너뜀:', e instanceof Error ? e.message : 'unknown')
  }
  const [{ data: profile }, { data: input }] = await Promise.all([
    supabase.from('profiles').select('onboarded_at').eq('id', uid).maybeSingle(),
    admin.from('profiles').select('applicant_agreed_at').eq('id', uid).maybeSingle(),
  ])
  return loginRedirect({
    newlyMatched,
    onboarded: !!profile?.onboarded_at,
    hasApplicantInput: !!input?.applicant_agreed_at,
    next,
  })
}
