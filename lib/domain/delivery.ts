import type { Stage } from '../../types/contracts'
import { DELIVERY_LATE_DAYS } from './constants'
import { addDays, toSeoulDate } from './dates'

/** 배송 단계 순서. DB applications.stage·notifications.stage check도 같이 바꿔야 함(마이그레이션 필요) */
export const STAGES = ['confirmed', 'preparing', 'shipped', 'received'] as const satisfies readonly Stage[]

/** 발송 완료 안내(알림·푸시·홈 배너·배송 현황) */
export const POST_NOTE = '우편이라 보통 3~4일 걸려요'

/** 알림 목록·푸시·홈 배너가 함께 쓰는 배송 단계 문구(받았어요는 푸시 대상이 아니라 화면에만 있다). 홈 배너는 shipped를 "씨앗을 보냈어요" + POST_NOTE 두 줄로 나눈다 */
export const DELIVERY_NOTICE_TEXT: Record<'confirmed' | 'preparing' | 'shipped', string> = {
  confirmed: '신청이 확인됐어요',
  preparing: '씨앗을 보낼 준비를 하고 있어요',
  shipped: `씨앗을 보냈어요. ${POST_NOTE}`,
}

/** 발송 완료 후 7일이 지나도 받았어요가 없음: shipped이고 서울 날짜(shipped_at) + 7 < 오늘 */
export function isDeliveryLate(stage: Stage, shippedAt: string | null, today: string): boolean {
  return stage === 'shipped' && shippedAt !== null && addDays(toSeoulDate(shippedAt), DELIVERY_LATE_DAYS) < today
}
