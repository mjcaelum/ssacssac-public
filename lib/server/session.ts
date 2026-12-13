import 'server-only'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { createServerClient } from '@/lib/supabase/server'
import { addDays, todaySeoul } from '@/lib/domain/dates'
import { SEASON_LAST_DAY } from '@/lib/domain/constants'
import { contactOf } from '@/lib/domain/phone'
import type { Contact } from '@/types/contracts'
import { BUCKET } from './storage'

export type Supabase = Awaited<ReturnType<typeof createServerClient>>

/** 로그인 사용자 id. 없으면 null */
export async function userIdOf(supabase: Supabase): Promise<string | null> {
  const { data } = await supabase.auth.getClaims()
  return data?.claims.sub ?? null
}

// 규칙: 무한 스크롤 등 읽기 함수는 requireUser()(없으면 /login), 쓰기 동작은 userSession()(없으면 UNAUTHENTICATED).

/** 사용자 읽기 함수용: 로그인 안 됐으면 /login */
export async function requireUser(): Promise<{ supabase: Supabase; uid: string }> {
  const supabase = await createServerClient()
  const uid = await userIdOf(supabase)
  if (!uid) redirect('/login')
  return { supabase, uid }
}

/** 사용자 동작용: 로그인 안 됐으면 null(→ UNAUTHENTICATED) */
export async function userSession(): Promise<{ supabase: Supabase; uid: string } | null> {
  const supabase = await createServerClient()
  const uid = await userIdOf(supabase)
  return uid ? { supabase, uid } : null
}

/** 운영자인가(RPC is_admin). proxy.ts는 server-only를 못 써서 따로 부른다 */
export async function isAdmin(supabase: Supabase): Promise<boolean> {
  return (await supabase.rpc('is_admin')).data === true
}

/** 운영자 읽기 함수용: 운영자가 아니면 /admin/login */
export async function requireAdmin(): Promise<Supabase> {
  const supabase = await createServerClient()
  if (!(await userIdOf(supabase)) || !(await isAdmin(supabase))) redirect('/admin/login')
  return supabase
}

/** 운영자 동작용: 운영자가 아니면 null(→ FORBIDDEN) */
export async function adminOrNull(): Promise<Supabase | null> {
  const supabase = await createServerClient()
  return (await userIdOf(supabase)) && (await isAdmin(supabase)) ? supabase : null
}

/** images 버킷(public) 경로 → URL */
export function imageUrl(supabase: Supabase, path: string | null): string | null {
  return path ? supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl : null
}

// 렌더 한 번에 한 칸. 클라이언트는 함수마다 새로 만들어 supabase를 키로 쓰면 맞지 않으므로 인자 없는 cache에 결과를 둔다.
// React cache는 렌더 밖(Route Handler 등)에서는 부를 때마다 새 칸을 돌려주므로 메모하지 않는다.
const seasonSlot = cache((): { row?: ReturnType<typeof loadCurrentSeason> } => ({}))

/** 진행 중 시즌(서울 오늘이 [모집 시작, 시작일+55] 안). 겹침 금지라 최대 하나. 렌더 한 번에 한 번만 읽는다(seasons는 모두 읽기) */
export function currentSeasonRow(supabase: Supabase) {
  const slot = seasonSlot()
  return (slot.row ??= loadCurrentSeason(supabase))
}

async function loadCurrentSeason(supabase: Supabase) {
  const today = todaySeoul()
  const { data } = await supabase
    .from('seasons')
    .select('*')
    .lte('recruit_start', today)
    .gte('start_date', addDays(today, -SEASON_LAST_DAY))
    .maybeSingle()
  return data
}

/** 시즌 문의처, 없으면 서비스 기본 문의처 */
export async function contactFor(supabase: Supabase, seasonContact: string | null): Promise<Contact | null> {
  const { data } = await supabase.from('app_settings').select('contact').maybeSingle()
  return contactOf(seasonContact, data?.contact ?? null)
}

/** 진행 중 시즌 문의처, 없으면 서비스 기본 문의처, 둘 다 없으면 null */
export async function currentContact(supabase: Supabase): Promise<Contact | null> {
  const season = await currentSeasonRow(supabase)
  return contactFor(supabase, season?.contact ?? null)
}

/** 진행 중 시즌의 내 신청 건 + 시즌·씨앗 종류(신청 건 종류, 없으면 시즌 종류) */
export async function myCurrentApplication(supabase: Supabase, uid: string) {
  const season = await currentSeasonRow(supabase)
  if (!season) return null
  const { data: app } = await supabase
    .from('applications')
    .select('*')
    .eq('season_id', season.id)
    .eq('user_id', uid)
    .maybeSingle()
  if (!app) return null
  const { data: species } = await supabase
    .from('plant_species')
    .select('name, image_path')
    .eq('id', app.species_id ?? season.species_id)
    .single()
  return { app, season, species }
}
