'use server'
import { redirect } from 'next/navigation'
import { fail, type Result } from '@/types/contracts'
import { createServerClient } from '@/lib/supabase/server'
import { adminSignInSchema } from '@/lib/domain/schemas'
import { isAdmin } from '../../session'

// 모든 운영자 동작은 여기서 is_admin을 확인하고, 쓰기는 운영자 세션 + RLS(운영자 정책)로 한다. 이 폴더는 service role을 쓰지 않는다(배송 푸시는 lib/server/push.ts).

/** A-LG-01: admins에 없으면 바로 로그아웃하고 FORBIDDEN */
export async function adminSignIn(email: string, password: string): Promise<Result> {
  // 임시(출시 전): 아이디만 치면 @admin.com을 붙인다. 비밀번호 admin과 함께 실제 명단을 올리기 전에 바꾼다
  const input = adminSignInSchema.safeParse({ email: email.includes('@') ? email.trim() : `${email.trim()}@admin.com`, password })
  if (!input.success) return fail('INVALID_INPUT')
  const supabase = await createServerClient()
  const { error } = await supabase.auth.signInWithPassword(input.data)
  if (error) return fail('INVALID_INPUT')
  if (!(await isAdmin(supabase))) {
    await supabase.auth.signOut()
    return fail('FORBIDDEN')
  }
  return { ok: true }
}

/** 운영자 로그아웃 후 /admin/login */
export async function adminSignOut(): Promise<void> {
  const supabase = await createServerClient()
  await supabase.auth.signOut()
  redirect('/admin/login')
}
