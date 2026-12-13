import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { finishLogin } from '@/lib/server/login'

// 개발용 로그인(카카오 없이 화면 확인). DEV_LOGIN=1 인 로컬에서만 열리고 그 밖에는 404.
// GET /auth/dev?as=a|b&next=/home
// 신청 명단 매칭은 로그인 뒤 M-LG-04(/welcome/applicant)에 이름·번호를 넣어서 확인한다.
const DEV_USERS = {
  a: { email: 'dev-a@seed-forest.test', nickname: '개발자A' },
  b: { email: 'dev-b@seed-forest.test', nickname: '개발자B' },
} as const

export async function GET(request: NextRequest) {
  if (process.env.DEV_LOGIN !== '1' || process.env.VERCEL_ENV === 'production') {
    return new NextResponse(null, { status: 404 })
  }
  const { searchParams, origin } = request.nextUrl
  const who = DEV_USERS[searchParams.get('as') === 'b' ? 'b' : 'a']

  const admin = createAdminClient()
  // 이미 있으면 email_exists 오류가 나고 그대로 쓴다
  await admin.auth.admin.createUser({ email: who.email, email_confirm: true })
  const { data: link, error } = await admin.auth.admin.generateLink({ type: 'magiclink', email: who.email })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // 이메일 가입은 handle_new_user가 프로필을 만들지 않으므로 여기서 만든다
  await admin.from('profiles').upsert({ id: link.user.id, nickname: who.nickname }, { onConflict: 'id', ignoreDuplicates: true })

  const supabase = await createServerClient()
  const { error: otpError } = await supabase.auth.verifyOtp({ type: 'email', token_hash: link.properties.hashed_token })
  if (otpError) return NextResponse.json({ error: otpError.message }, { status: 500 })

  const to = await finishLogin(supabase, link.user.id, searchParams.get('next'))
  return NextResponse.redirect(new URL(to, origin))
}
