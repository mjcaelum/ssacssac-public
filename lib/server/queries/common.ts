import 'server-only'
import type { CampaignIntro, Contact } from '@/types/contracts'
import { createAdminClient } from '@/lib/supabase/admin'
import { createServerClient } from '@/lib/supabase/server'
import { currentContact, requireUser } from '../session'

/** 문의처 안내 팝업: 진행 중 시즌 문의처, 없으면 서비스 기본 문의처, 둘 다 없으면 null */
export async function getContact(): Promise<Contact | null> {
  const { supabase } = await requireUser()
  return currentContact(supabase)
}

/** M-LG-01: 로그인 전에 읽는 신청 링크. app_settings는 비로그인(anon)도 읽을 수 있어(RLS app_settings_read) 일반 클라이언트로 읽는다. 없으면 null(줄을 숨김) */
export async function getApplyUrl(): Promise<string | null> {
  const supabase = await createServerClient()
  const { data, error } = await supabase.from('app_settings').select('apply_url').maybeSingle()
  if (error) console.error(`getApplyUrl: ${error.message}`)
  return data?.apply_url ?? null
}

/**
 * M-LG-01 "씨앗의 숲이 뭔가요?" 팝업이 여는 소개 글: 기수가 가장 큰 시즌의 신청 안내 링크(seasons.apply_url). 시즌이 없으면 null.
 * seasons는 비로그인(anon)이 못 읽어(RLS seasons_read는 authenticated) 서버에서 service role로 기수와 링크 두 값만 읽는다
 */
export async function getCampaignIntro(): Promise<CampaignIntro | null> {
  const { data, error } = await createAdminClient().from('seasons').select('number, apply_url').order('number', { ascending: false }).limit(1).maybeSingle()
  if (error) console.error(`getCampaignIntro: ${error.message}`)
  return data ? { seasonNumber: data.number, url: data.apply_url } : null
}
