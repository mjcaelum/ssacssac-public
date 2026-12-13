import 'server-only'
import type { ApplicantInfo, ApplicantStatus, ApplicationSummary } from '@/types/contracts'
import { formatPhone } from '@/lib/domain/phone'
import { createAdminClient } from '@/lib/supabase/admin'
import { currentContact, imageUrl, myCurrentApplication, requireUser, type Supabase } from '../session'

/** M-LG-02: 진행 중 시즌 내 신청 건. 없으면 null(화면이 finishOnboarding 후 /home으로). 전화번호는 보내지 않는다 */
export async function getMyApplication(): Promise<ApplicationSummary | null> {
  const { supabase, uid } = await requireUser()
  const mine = await myCurrentApplication(supabase, uid)
  if (!mine) return null
  return {
    name: mine.app.name,
    seasonNumber: mine.season.number,
    speciesName: mine.species?.name ?? '',
    speciesImageUrl: imageUrl(supabase, mine.species?.image_path ?? null),
    stage: mine.app.stage as ApplicationSummary['stage'],
    appliedAt: mine.app.applied_at,
  }
}

/**
 * 신청 연결 상태(M-LG-04·M-ST-01). 신청 입력 열은 사용자 세션으로 못 읽어 service role로 본인 행만 읽는다.
 * linked = 진행 중 시즌 신청이 이 계정에 연결됨, pending = 입력값만 있음, none = 입력값 없음
 */
export async function applicantStateOf(supabase: Supabase, uid: string) {
  const [{ data: input }, mine] = await Promise.all([
    createAdminClient().from('profiles').select('applicant_name, phone').eq('id', uid).maybeSingle(),
    myCurrentApplication(supabase, uid),
  ])
  const saved = input?.applicant_name && input.phone ? { name: input.applicant_name, phone: input.phone } : null
  const status: ApplicantStatus = mine ? 'linked' : saved ? 'pending' : 'none'
  return { status, saved, mine }
}

/** M-LG-04 읽기: 저장된 입력값과(linked면) 명단의 값. 본인 것이라 번호를 가리지 않는다 */
export async function getApplicantInfo(): Promise<ApplicantInfo> {
  const { supabase, uid } = await requireUser()
  const [{ status, saved, mine }, contact] = await Promise.all([applicantStateOf(supabase, uid), currentContact(supabase)])
  return {
    status,
    input: saved ? { name: saved.name, phoneDisplay: formatPhone(saved.phone) } : null,
    linked: mine
      ? { seasonNumber: mine.season.number, name: mine.app.name, phoneDisplay: formatPhone(mine.app.phone) }
      : null,
    contact,
  }
}
