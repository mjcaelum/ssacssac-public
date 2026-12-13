import 'server-only'
import { redirect } from 'next/navigation'
import type { SettingsData } from '@/types/contracts'
import { currentContact, requireUser } from '../session'
import { applicantStateOf } from './welcome'

/** M-ST-01 설정. 문의처 = 진행 중 시즌 문의처, 없으면 서비스 기본 문의처. 약관 링크가 없으면 null(줄 숨김) */
export async function getSettings(): Promise<SettingsData> {
  const { supabase, uid } = await requireUser()
  const [{ data: profile }, { data: app }, contact, applicant] = await Promise.all([
    supabase.from('profiles').select('nickname, push_water, push_delivery, regions(code, sido, sigungu)').eq('id', uid).maybeSingle(),
    supabase.from('app_settings').select('terms_url, privacy_url').maybeSingle(),
    currentContact(supabase),
    applicantStateOf(supabase, uid),
  ])
  if (!profile) redirect('/login') // 프로필 없는 계정(운영자·탈퇴 직후)
  const r = profile.regions
  return {
    nickname: profile.nickname,
    kakaoConnected: true,
    region: r ? { code: r.code, label: `${r.sido} ${r.sigungu}` } : null,
    contact,
    termsUrl: app?.terms_url ?? null,
    privacyUrl: app?.privacy_url ?? null,
    version: process.env.NEXT_PUBLIC_APP_VERSION ?? '',
    push: { water: profile.push_water, delivery: profile.push_delivery },
    applicantStatus: applicant.status,
  }
}
