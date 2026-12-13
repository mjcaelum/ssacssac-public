import { expect, it } from 'vitest'
import { deadTokens, sendPush } from './fcm'

it('등록이 풀린 토큰만 고른다', () => {
  expect(deadTokens(['a', 'b', 'c'], [
    { success: true },
    { success: false, error: { code: 'messaging/registration-token-not-registered' } },
    { success: false, error: { code: 'messaging/internal-error' } },
  ])).toEqual(['b'])
})
it('잘못된 토큰 형식도 지운다', () => {
  expect(deadTokens(['a'], [{ success: false, error: { code: 'messaging/invalid-registration-token' } }])).toEqual(['a'])
})
it('토큰이 없거나 서비스 계정이 없으면 던지지 않고 0을 돌려준다', async () => {
  delete process.env.FIREBASE_SERVICE_ACCOUNT
  const msg = { title: 't', body: 'b', path: '/' }
  expect(await sendPush([], msg)).toEqual({ sent: 0, removed: 0 })
  expect(await sendPush(['x'], msg)).toEqual({ sent: 0, removed: 0 })
})
