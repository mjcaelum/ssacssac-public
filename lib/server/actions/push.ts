'use server'
// 앱(Capacitor) 푸시: 토큰 등록, 알림 설정. 사용자는 세션에서만 정한다(인자로 받지 않는다).
import { revalidatePath } from 'next/cache'
import { fail, type Result } from '@/types/contracts'
import { createAdminClient } from '@/lib/supabase/admin'
import { userSession } from '../session'

/** push_tokens는 RLS 정책이 없어 service role로만 쓴다. 같은 토큰이 다른 사용자 것이었으면 지금 사용자로 바뀐다 */
export async function registerPushToken(token: string, platform: 'android' | 'ios'): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (typeof token !== 'string' || token.length < 1 || token.length > 4096) return fail('INVALID_INPUT')
  if (platform !== 'android' && platform !== 'ios') return fail('INVALID_INPUT')
  const { error } = await createAdminClient()
    .from('push_tokens')
    .upsert({ token, user_id: s.uid, platform, updated_at: new Date().toISOString() }, { onConflict: 'token' })
  if (error) throw new Error(`registerPushToken: ${error.message}`)
  return { ok: true }
}

/** 설정 화면 알림 켜기·끄기. 받은 값만 바꾼다 */
export async function setPushPrefs(prefs: { water?: boolean; delivery?: boolean }): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  const patch: { push_water?: boolean; push_delivery?: boolean } = {}
  if (typeof prefs?.water === 'boolean') patch.push_water = prefs.water
  if (typeof prefs?.delivery === 'boolean') patch.push_delivery = prefs.delivery
  if (!Object.keys(patch).length) return fail('INVALID_INPUT')
  const { data, error } = await s.supabase.from('profiles').update(patch).eq('id', s.uid).select('id')
  if (error) return fail('INVALID_INPUT')
  if (!data?.length) return fail('NOT_FOUND')
  revalidatePath('/settings')
  return { ok: true }
}
