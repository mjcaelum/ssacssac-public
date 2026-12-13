import { describe, expect, it } from 'vitest'
import { safeNext } from './login'
import { deliveryPushMessage, isForwardStage, isWaterPushDay, waterPushBatches, waterPushMessage } from './push'

const T = '2026-11-25'
const plant = (o: Partial<Parameters<typeof isWaterPushDay>[0]> = {}) =>
  ({ nickname: '맨드라미', interval: 3, lastWateredOn: '2026-11-22', snoozedTo: null, startedOn: '2026-11-01', ...o })

describe('isWaterPushDay', () => {
  it('다음 물 줄 날이 정확히 오늘이면 보낸다', () => expect(isWaterPushDay(plant(), T)).toBe(true))
  it('지난 식물은 보내지 않는다', () => expect(isWaterPushDay(plant({ lastWateredOn: '2026-11-21' }), T)).toBe(false))
  it('오늘 이미 물을 줬으면 보내지 않는다', () => expect(isWaterPushDay(plant({ lastWateredOn: T }), T)).toBe(false))
  it('미룬 날이 오늘이면 보낸다', () => expect(isWaterPushDay(plant({ lastWateredOn: '2026-11-21', snoozedTo: T }), T)).toBe(true))
  it('내일로 미뤘으면 보내지 않는다', () => expect(isWaterPushDay(plant({ snoozedTo: '2026-11-26' }), T)).toBe(false))
  it('기록 없는 식물은 시작한 날 + 간격인 날 한 번만', () => {
    expect(isWaterPushDay(plant({ lastWateredOn: null, startedOn: '2026-11-22' }), T)).toBe(true)
    expect(isWaterPushDay(plant({ lastWateredOn: null, startedOn: '2026-11-21' }), T)).toBe(false)
    expect(isWaterPushDay(plant({ lastWateredOn: null, startedOn: T }), T)).toBe(false)
  })
})

describe('waterPushMessage', () => {
  it('0개면 null', () => expect(waterPushMessage([])).toBeNull())
  it('1·2·3개 이상 문구', () => {
    expect(waterPushMessage(['맨드라미'])).toEqual({ title: '오늘은 물 주는 날이에요', body: '맨드라미에게 물을 주세요', path: '/manage' })
    expect(waterPushMessage(['맨드라미', '몬스테라'])?.body).toBe('맨드라미, 몬스테라에게 물을 주세요')
    expect(waterPushMessage(['맨드라미', '몬스테라', '고무나무'])?.body).toBe('맨드라미, 몬스테라 외 1개에게 물을 주세요')
    expect(waterPushMessage(['a', 'b', 'c', 'd', 'e'])?.body).toBe('a, b 외 3개에게 물을 주세요')
  })
})

describe('waterPushBatches', () => {
  const user = (o = {}) => ({ userId: 'u1', sentOn: null, tokens: ['t1'], plants: [plant()], ...o })
  it('대상 식물이 있는 사용자만 한 통', () => {
    expect(waterPushBatches([user()], T)).toEqual([{ userId: 'u1', tokens: ['t1'], message: waterPushMessage(['맨드라미']) }])
  })
  it('오늘 이미 보낸 사용자는 뺀다(예약 작업 재실행)', () => expect(waterPushBatches([user({ sentOn: T })], T)).toEqual([]))
  it('토큰이 없거나 대상 식물이 없으면 뺀다', () => {
    expect(waterPushBatches([user({ tokens: [] })], T)).toEqual([])
    expect(waterPushBatches([user({ plants: [plant({ lastWateredOn: T })] })], T)).toEqual([])
  })
})

describe('배송 푸시', () => {
  it('앞으로 간 변경만', () => {
    expect(isForwardStage('confirmed', 'preparing')).toBe(true)
    expect(isForwardStage('confirmed', 'shipped')).toBe(true)
    expect(isForwardStage('shipped', 'preparing')).toBe(false)
    expect(isForwardStage('shipped', 'shipped')).toBe(false)
  })
  it('문구와 경로', () => {
    expect(deliveryPushMessage('shipped')).toEqual({ title: '싹싹', body: '씨앗을 보냈어요. 우편이라 보통 3~4일 걸려요', path: '/delivery' })
    expect(deliveryPushMessage('received')).toBeNull()
  })
})

it('푸시 path는 앱 안 경로만', () => {
  expect(safeNext('https://evil.example')).toBeNull()
  expect(safeNext('//evil.example')).toBeNull()
  expect(safeNext('/manage')).toBe('/manage')
})
