// FCM 푸시 발송. 서비스 계정(FIREBASE_SERVICE_ACCOUNT)이 없거나 호출이 실패해도 던지지 않는다.
// server-only는 넣지 않는다(kma.ts와 같다). 서버 전용 admin 클라이언트는 필요할 때 불러와 vitest가 이 파일을 읽을 수 있게 한다.
import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getMessaging } from 'firebase-admin/messaging'
import type { PushMessage } from '@/lib/domain/push'

const DEAD_CODES = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
])
const BATCH = 500

/** FCM 응답에서 지울 토큰(등록 해제·형식 오류)을 고른다. */
export function deadTokens(tokens: string[], responses: { success: boolean; error?: { code: string } }[]): string[] {
  return tokens.filter((_, i) => !responses[i]?.success && DEAD_CODES.has(responses[i]?.error?.code ?? ''))
}

/** 실패해도 던지지 않는다. 만료 토큰은 push_tokens에서 지운다. 보낸 수를 돌려준다 */
export async function sendPush(tokens: string[], message: PushMessage): Promise<{ sent: number; removed: number }> {
  if (tokens.length === 0) return { sent: 0, removed: 0 }
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT
  if (!raw) {
    console.error('FIREBASE_SERVICE_ACCOUNT가 없어 푸시를 보내지 않았습니다')
    return { sent: 0, removed: 0 }
  }
  let account: unknown
  try {
    account = JSON.parse(raw)
  } catch {
    // 파싱 오류 메시지에는 입력 일부(키)가 들어 있어 남기지 않는다
    console.error('FIREBASE_SERVICE_ACCOUNT가 올바른 JSON이 아닙니다')
    return { sent: 0, removed: 0 }
  }
  let sent = 0
  let removed = 0
  try {
    if (getApps().length === 0) initializeApp({ credential: cert(account as Parameters<typeof cert>[0]) })
    const messaging = getMessaging()
    const { createAdminClient } = await import('@/lib/supabase/admin')
    for (let i = 0; i < tokens.length; i += BATCH) {
      const chunk = tokens.slice(i, i + BATCH)
      const res = await messaging.sendEachForMulticast({
        tokens: chunk,
        notification: { title: message.title, body: message.body },
        data: { path: message.path },
      })
      sent += res.successCount
      // 토큰별 실패는 던지지 않아서 여기서 남기지 않으면 원인을 알 수 없다(코드만, 토큰은 남기지 않는다)
      if (res.failureCount > 0) {
        console.error('푸시 실패', res.failureCount, [...new Set(res.responses.map((r) => r.error?.code).filter(Boolean))].join(','))
      }
      const dead = deadTokens(chunk, res.responses)
      // 긴 토큰 500개를 한 .in()에 넣으면 URL 한도를 넘어 매번 실패한다
      for (let j = 0; j < dead.length; j += 30) {
        const part = dead.slice(j, j + 30)
        const { error } = await createAdminClient().from('push_tokens').delete().in('token', part)
        if (error) console.error('만료 토큰 삭제 실패', error.message)
        else removed += part.length
      }
    }
  } catch (e) {
    console.error('푸시 발송 실패', e instanceof Error ? e.message : 'unknown')
  }
  return { sent, removed }
}
