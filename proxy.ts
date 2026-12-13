import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import type { Database } from '@/types/db'
import { supabasePublishableKey, supabaseUrl } from '@/lib/supabase/env'

// 세션 갱신 + 접근 제어(03-structure 3장). 낙관적 검사일 뿐이고 실제 권한은 RLS와 서버 함수가 지킨다.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })
  const supabase = createServerClient<Database>(supabaseUrl(), supabasePublishableKey(), {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet, headers) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        Object.entries(headers).forEach(([k, v]) => response.headers.set(k, v))
      },
    },
  })

  const { pathname, search } = request.nextUrl
  const { data } = await supabase.auth.getClaims()
  const uid = data?.claims.sub ?? null

  const redirect = (to: string) => {
    const res = NextResponse.redirect(new URL(to, request.url))
    response.cookies.getAll().forEach((c) => res.cookies.set(c))
    return res
  }
  const isAdmin = async () => (await supabase.rpc('is_admin')).data === true

  if (pathname.startsWith('/auth/') || pathname === '/admin/login') return response

  if (pathname.startsWith('/admin')) {
    if (!uid || !(await isAdmin())) return redirect('/admin/login')
    return response
  }

  if (pathname === '/login') return uid ? redirect('/home') : response
  if (!uid) return redirect(`/login?next=${encodeURIComponent(pathname + search)}`)

  const { data: profile } = await supabase.from('profiles').select('onboarded_at').eq('id', uid).maybeSingle()
  if (!profile) return (await isAdmin()) ? redirect('/admin/seasons') : response
  if (!profile.onboarded_at && !pathname.startsWith('/welcome')) return redirect('/welcome/applicant')
  return response
}

export const config = {
  // 정적 파일, 이미지, Route Handler(/api: cron은 CRON_SECRET으로 따로 검사)는 건너뛴다
  matcher: ['/((?!_next/static|_next/image|api/|favicon.ico|assets/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
}
