'use server'
import { revalidatePath } from 'next/cache'
import { fail, type ApplicantInfoInput, type ApplicantMatch, type Result } from '@/types/contracts'
import { createAdminClient } from '@/lib/supabase/admin'
import { applicantInfoSchema } from '@/lib/domain/schemas'
import { formatPhone } from '@/lib/domain/phone'
import { currentContact, myCurrentApplication, userSession } from '../session'

/**
 * 첫 로그인 흐름(M-LG-04 → M-LG-02)을 끝냈다고 적는다. proxy·loginRedirect가 이 값(onboarded_at)으로 /welcome에 붙잡는다.
 * 이미 적힌 값은 덮지 않는다(설정 모드에서는 부르지 않는다)
 */
export async function finishOnboarding(): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  const { supabase, uid } = s
  const { error } = await supabase
    .from('profiles')
    .update({ onboarded_at: new Date().toISOString() })
    .eq('id', uid)
    .is('onboarded_at', null)
  // revalidatePath를 부르지 않는다: M-LG-02 서버 컴포넌트가 렌더 중에 부를 수 있고, proxy는 요청마다 DB를 읽는다
  return error ? fail('INVALID_INPUT') : { ok: true }
}

/**
 * M-LG-04: 동의를 확인한 뒤 이름·번호·동의 시각을 함께 저장하고 진행 중 시즌 명단에서 찾는다.
 * NOT_FOUND·ALREADY_LINKED는 오류가 아니다(입력값은 남겨 로그인·명단 업로드 때 다시 찾는다).
 * 이미 연결된 사람은 바꾸지 못한다(문의로만).
 */
export async function submitApplicantInfo(input: ApplicantInfoInput): Promise<Result<ApplicantMatch>> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  const { supabase, uid } = s
  const parsed = applicantInfoSchema.safeParse(input)
  if (!parsed.success) return fail('INVALID_INPUT')
  const { name, phone } = parsed.data

  if (await myCurrentApplication(supabase, uid)) return fail('APPLICATION_LINKED')

  // 세 열은 서버(service role)만 쓴다: 남의 번호로 남의 신청을 가져가는 직접 쓰기를 막는다
  const admin = createAdminClient()
  const { error } = await admin
    .from('profiles')
    .update({ applicant_name: name, phone, applicant_agreed_at: new Date().toISOString() })
    .eq('id', uid)
  if (error) return fail('INVALID_INPUT')
  const { data: match, error: matchError } = await admin.rpc('match_application', { uid })
  if (matchError) {
    console.error('[applicant] 매칭 실패:', matchError.message)
    return fail('INVALID_INPUT')
  }

  revalidatePath('/', 'layout')
  // ALREADY_MINE은 위에서 걸러지지만 동시에 연결된 경우를 위해 FOUND로 둔다
  if (match === 'LINKED' || match === 'ALREADY_MINE') return { ok: true, match: 'FOUND' }
  return {
    ok: true,
    match: match === 'ALREADY_LINKED' ? 'ALREADY_LINKED' : 'NOT_FOUND',
    name,
    phoneDisplay: formatPhone(phone),
    contact: await currentContact(supabase),
  }
}
