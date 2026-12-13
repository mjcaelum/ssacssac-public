// 관리 홈 "오늘의 돌봄"(CARE, mj 결정 2026-12-09). 서버·클라이언트 모두 쓰는 순수 함수(server-only 금지).
import { diffDays } from './dates'
import { managePinned } from './plants'
import { isWaterDue, nextWateringDate } from './watering'
import { josa } from './josa'

export type CarePlant = { id: string; nickname: string; nextWateringDate: string; isDue: boolean; wateredToday: boolean }

/**
 * 오늘 "물 줬어요"를 누른 뒤의 식물(관리 홈 낙관적 갱신용, QA CARE F13). 서버가 다시 그린 값(plantCard)과 같게:
 * lastWateredOn = today, 다음 물 줄 날 = nextWateringDate(today, 간격, 미룬 날, today), isDue·wateredToday도 그 값으로.
 * 미룬 날(snoozed_to)은 넘기지 않는다(null): "아직 축축해요"는 물 줄 날이 오늘이거나 지났을 때만 되고 max(next, 그날) + 1
 * = 그날 + 1 ≤ today + 1 ≤ today + 간격(간격 ≥ WATER_INTERVAL_MIN = 1)이라, 물 준 뒤에는 미룬 날이 결과를 바꾸지 못한다.
 */
export function afterWatering<T extends CarePlant & { intervalDays: number; lastWateredOn: string | null }>(plant: T, today: string): T {
  const next = nextWateringDate(today, plant.intervalDays, null, today)
  return { ...plant, lastWateredOn: today, wateredToday: true, nextWateringDate: next, isDue: isWaterDue(next, today) }
}

/** 오늘의 돌봄 대상: isDue || wateredToday, 입력 순서 유지 */
export function careToday<T extends CarePlant>(plants: T[]): T[] {
  return plants.filter((p) => p.isDue || p.wateredToday)
}

/**
 * 오늘 물 주기 전 기준 물 줄 날(E3, 서버 getManageList가 채움). 오늘 안 줬으면 지금 다음 물 줄 날 그대로,
 * 오늘 줬으면 오늘 기록 바로 전 기록 + 간격(전 기록이 없으면 오늘). 미룬 날(snoozed_to)은 물을 주면 DB 트리거가 지워
 * 알 수 없으므로 빼고 계산한다(미룬 식물에 물 준 경우만 물 주기 전과 다를 수 있음).
 */
export function careDueOn(
  card: { nextWateringDate: string; wateredToday: boolean },
  previousWateredOn: string | null,
  intervalDays: number,
  today: string,
): string {
  return card.wateredToday ? nextWateringDate(previousWateredOn, intervalDays, null, today) : card.nextWateringDate
}

type CareOrderPlant = CarePlant & { careDueOn: string; createdAt: string; seedTag: { tone: string } | null }

/**
 * 오늘의 돌봄 줄 순서(E3, mj 결정 2026-12-09): 대상(careToday)만, 진행 중 시즌 씨앗 먼저 → "오늘 대상이 된 날"
 * (= min(careDueOn, 오늘)) → 먼저 등록한 것. 물을 줘도 세 값이 바뀌지 않아 카드가 제자리에 있다.
 * 낙관적 갱신(afterWatering)은 careDueOn을 그대로 두므로 물 준 직후·서버가 다시 그린 뒤·새로 열었을 때 순서가 같다.
 */
export function careOrder<T extends CareOrderPlant>(plants: T[], today: string): T[] {
  const since = (p: T) => (p.careDueOn < today ? p.careDueOn : today)
  return careToday(plants).sort(
    (a, b) => managePinned(a) - managePinned(b) || since(a).localeCompare(since(b)) || a.createdAt.localeCompare(b.createdAt),
  )
}

/** "오늘 물 줬어요" | "마지막 물 N일 전" | "물 준 기록 없음" */
export function lastWateredLabel(lastWateredOn: string | null, today: string): string {
  if (!lastWateredOn) return '물 준 기록 없음'
  const n = diffDays(lastWateredOn, today)
  return n <= 0 ? '오늘 물 줬어요' : `마지막 물 ${n}일 전`
}

/** 오늘 기준 "내일" | "모레" | "N일 뒤". 오늘이거나 지난 날이면 "오늘" */
export function dayAfterLabel(date: string, today: string): string {
  const n = diffDays(today, date)
  if (n <= 0) return '오늘'
  if (n === 1) return '내일'
  if (n === 2) return '모레'
  return `${n}일 뒤`
}

/** today 뒤에 물 줄 식물 중 가장 이른 것(같으면 입력 순서. 관리 홈은 manageOrder로 서버와 같은 순서를 넘긴다, E7) */
function nextUp(plants: CarePlant[], today: string): CarePlant | null {
  let best: CarePlant | null = null
  for (const p of plants) {
    if (p.nextWateringDate > today && (!best || p.nextWateringDate < best.nextWateringDate)) best = p
  }
  return best
}

/** " {내일은} {C} 차례예요." 꼬리. 다음 식물이 없으면 null */
function nextTurn(plants: CarePlant[], today: string): string | null {
  const c = nextUp(plants, today)
  return c ? `${josa(dayAfterLabel(c.nextWateringDate, today), '은', '는')} ${c.nickname} 차례예요.` : null
}

/** 씨앗 박사 대사. justWateredId = 이번 화면에서 방금 물 준 식물(없으면 null) */
export function careDoctorLine(plants: CarePlant[], today: string, justWateredId: string | null): string {
  const targets = careToday(plants)
  const left = targets.filter((p) => p.isDue && !p.wateredToday)
  const done = targets.filter((p) => p.wateredToday)

  if (targets.length === 0) {
    const tail = nextTurn(plants, today)
    return tail ? `오늘은 물 줄 식물이 없어요. ${tail}` : '오늘은 물 줄 식물이 없어요.'
  }

  if (done.length === 0) {
    const [a, b] = left
    if (left.length === 1) return `${josa(a.nickname, '이', '가')} 목말라 보여요! 오늘 챙겨 볼까요?`
    if (left.length === 2)
      return `${josa(a.nickname, '이랑', '랑')} ${josa(b.nickname, '이', '가')} 목말라 보여요! 오늘 같이 챙겨 볼까요?`
    return `${a.nickname} 외 ${left.length - 1}개가 목말라 보여요! 오늘 같이 챙겨 볼까요?`
  }

  if (left.length > 0) {
    const x = done.find((p) => p.id === justWateredId) ?? done[0]
    const b = left[0]
    const ask = left.length === 1 ? `${b.nickname}도 부탁해요.` : `${b.nickname} 외 ${left.length - 1}개도 부탁해요.`
    return `${x.nickname} 확인 완료! 시원해졌대요 💧 ${ask}`
  }

  const tail = nextTurn(plants, today)
  return tail ? `오늘 돌봄 끝! 🎉 ${tail}` : '오늘 돌봄 끝! 🎉'
}
