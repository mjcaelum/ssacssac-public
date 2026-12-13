import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { finishLogin } from '@/lib/server/login'

// M-LG-01 카카오 로그인 콜백: 코드 교환 → (저장된 신청 입력으로) 다시 매칭 → redirect. 카카오 전화번호는 받지 않는다
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get('code')
  const fail = () => NextResponse.redirect(new URL('/login?error=1', origin))
  if (!code) return fail()

  const supabase = await createServerClient()
  const { data, error } = await supabase.auth.exchangeCodeForSession(code)
  if (error || !data.session) return fail()

  const to = await finishLogin(supabase, data.user.id, searchParams.get('next'))
  return NextResponse.redirect(new URL(to, origin))
}
