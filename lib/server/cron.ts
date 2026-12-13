import 'server-only'
import { NextResponse } from 'next/server'

/**
 * Vercel Cron 인증: `Authorization: Bearer $CRON_SECRET`. 통과하면 null, 아니면 돌려줄 응답
 * (CRON_SECRET이 없으면 500, 다르면 401)
 */
export function cronRejection(request: Request): NextResponse | null {
  const secret = process.env.CRON_SECRET
  if (!secret) return NextResponse.json({ error: '환경 변수 CRON_SECRET이 없습니다.' }, { status: 500 })
  if (request.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  return null
}
