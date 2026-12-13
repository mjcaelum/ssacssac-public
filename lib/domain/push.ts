import type { Stage } from '../../types/contracts'
import { DELIVERY_NOTICE_TEXT, STAGES } from './delivery'
import { addDays } from './dates'
import { nextWateringDate } from './watering'

export type PushPlant = { nickname: string; interval: number; lastWateredOn: string | null; snoozedTo: string | null; startedOn: string }
export type PushUser = { userId: string; sentOn: string | null; tokens: string[]; plants: PushPlant[] }
export type PushMessage = { title: string; body: string; path: string }

/** 다음 물 줄 날이 정확히 오늘인 식물(지난 식물은 제외). 기록 없는 식물은 시작한 날 + 간격 */
export function isWaterPushDay(p: PushPlant, today: string): boolean {
  if (p.lastWateredOn) return nextWateringDate(p.lastWateredOn, p.interval, p.snoozedTo, today) === today
  const first = addDays(p.startedOn, p.interval)
  return (p.snoozedTo && p.snoozedTo > first ? p.snoozedTo : first) === today
}

export function waterPushMessage(names: string[]): PushMessage | null {
  if (names.length === 0) return null
  const who = names.length <= 2 ? names.join(', ') : `${names.slice(0, 2).join(', ')} 외 ${names.length - 2}개`
  return { title: '오늘은 물 주는 날이에요', body: `${who}에게 물을 주세요`, path: '/manage' }
}

/** 오늘 이미 보낸 사용자·토큰 없는 사용자·대상 식물 없는 사용자는 뺀다 */
export function waterPushBatches(users: PushUser[], today: string) {
  return users.flatMap((u) => {
    if (u.sentOn === today || u.tokens.length === 0) return []
    const message = waterPushMessage(u.plants.filter((p) => isWaterPushDay(p, today)).map((p) => p.nickname))
    return message ? [{ userId: u.userId, tokens: u.tokens, message }] : []
  })
}

export function isForwardStage(from: Stage, to: Stage): boolean {
  return STAGES.indexOf(to) > STAGES.indexOf(from)
}

export function deliveryPushMessage(stage: Stage): PushMessage | null {
  return stage === 'received' ? null : { title: '싹싹', body: DELIVERY_NOTICE_TEXT[stage], path: '/delivery' }
}
