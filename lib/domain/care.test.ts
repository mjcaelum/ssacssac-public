import { describe, expect, it } from 'vitest'
import { afterWatering, careDoctorLine, careDueOn, careOrder, careToday, dayAfterLabel, lastWateredLabel, type CarePlant } from './care'
import { manageOrder, plantCard, type PlantForCard } from './plants'

const T = '2026-12-09'
let seq = 0
const p = (nickname: string, o: Partial<CarePlant> = {}): CarePlant => ({
  id: `p${++seq}`,
  nickname,
  nextWateringDate: T,
  isDue: true,
  wateredToday: false,
  ...o,
})
// 오늘 물 준 식물(다음 물 줄 날은 뒤로 밀림)
const watered = (nickname: string, next = '2026-12-12') => p(nickname, { isDue: false, wateredToday: true, nextWateringDate: next })
// 아직 물 줄 날이 아닌 식물
const later = (nickname: string, next: string) => p(nickname, { isDue: false, nextWateringDate: next })

describe('afterWatering (QA CARE F13)', () => {
  const base: PlantForCard = {
    id: 'w1',
    nickname: '바질',
    imageUrl: null,
    waterIntervalDays: 3,
    speciesIntervalDays: null,
    snoozedTo: null,
    startedOn: '2026-12-01',
    lastWateredOn: '2026-12-05',
    seed: null,
  }
  // 낙관적 값이 서버가 다시 그린 값(plantCard에 오늘 기록을 더한 것)과 같은지
  const check = (o: Partial<PlantForCard>) => {
    const src = { ...base, ...o }
    const before = { ...plantCard(src, null, T), intervalDays: src.waterIntervalDays!, lastWateredOn: src.lastWateredOn }
    const server = plantCard({ ...src, lastWateredOn: T }, null, T)
    const opt = afterWatering(before, T)
    expect({ next: opt.nextWateringDate, isDue: opt.isDue, wateredToday: opt.wateredToday, last: opt.lastWateredOn }).toEqual({
      next: server.nextWateringDate,
      isDue: server.isDue,
      wateredToday: server.wateredToday,
      last: T,
    })
  }
  it('지난 물 줄 날 → 오늘 + 간격, 대상에서 빠지지 않음(wateredToday)', () => {
    check({})
    const opt = afterWatering({ ...plantCard(base, null, T), intervalDays: 3, lastWateredOn: base.lastWateredOn }, T)
    expect(opt.nextWateringDate).toBe('2026-12-12')
    expect(opt.isDue).toBe(false)
    expect(careToday([opt])).toEqual([opt])
  })
  it('기록 없음, 간격 1일, 달이 바뀜', () => {
    check({ lastWateredOn: null })
    check({ waterIntervalDays: 1 })
  })
  it('오늘로 미뤘던 식물·어제 미뤄 오늘이 된 식물도 서버 값과 같다', () => {
    check({ snoozedTo: T })
    check({ snoozedTo: '2026-12-10', lastWateredOn: '2026-12-02', waterIntervalDays: 1 })
  })
  it('마지막 식물에 물 주면 "다음 차례"가 서버와 같은 식물', () => {
    // 바질(간격 1) 하나만 오늘 대상, 토마토는 3일 뒤. 물 준 뒤 다음 차례는 내일 바질
    const basil = { id: 'b', nickname: '바질', nextWateringDate: T, isDue: true, wateredToday: false, intervalDays: 1, lastWateredOn: '2026-12-08' }
    const tomato = { id: 't', nickname: '토마토', nextWateringDate: '2026-12-11', isDue: false, wateredToday: false, intervalDays: 3, lastWateredOn: '2026-12-08' }
    // 고치기 전(다음 물 줄 날을 안 바꿈)에는 바질이 후보가 아니어서 토마토가 나왔다
    expect(careDoctorLine([{ ...basil, wateredToday: true }, tomato], T, 'b')).toBe('오늘 돌봄 끝! 🎉 모레는 토마토 차례예요.')
    expect(careDoctorLine([afterWatering(basil, T), tomato], T, 'b')).toBe('오늘 돌봄 끝! 🎉 내일은 바질 차례예요.')
  })
})

describe('careToday', () => {
  it('isDue 또는 wateredToday만, 입력 순서 유지', () => {
    const a = p('바질')
    const b = later('로즈마리', '2026-12-11')
    const c = watered('맨드라미')
    const d = p('토마토', { nextWateringDate: '2026-12-07' })
    expect(careToday([a, b, c, d])).toEqual([a, c, d])
  })
  it('빈 배열', () => expect(careToday([])).toEqual([]))
})

describe('careOrder · careDueOn (E3: 물을 줘도 오늘의 돌봄 카드가 제자리)', () => {
  type Src = PlantForCard & { previousWateredOn: string | null; createdAt: string }
  const mk = (id: string, createdAt: string, o: Partial<Src> = {}): Src => ({
    id,
    nickname: id,
    imageUrl: null,
    waterIntervalDays: 3,
    speciesIntervalDays: null,
    snoozedTo: null,
    startedOn: '2026-11-01',
    lastWateredOn: '2026-12-01',
    previousWateredOn: null,
    seed: null,
    createdAt,
    ...o,
  })
  // getManageList와 같은 계산(서버가 그린 목록: 관리 홈 순서 + careDueOn)
  const server = (list: Src[]) =>
    manageOrder(
      list.map((s) => {
        const card = plantCard(s, 'cur', T)
        const intervalDays = s.waterIntervalDays!
        return { ...card, intervalDays, lastWateredOn: s.lastWateredOn, createdAt: s.createdAt, careDueOn: careDueOn(card, s.previousWateredOn, intervalDays, T) }
      }),
    )
  // DB에 오늘 기록이 더해진 뒤(트리거가 미룬 날을 지움)
  const wateredSrc = (s: Src): Src => ({ ...s, previousWateredOn: s.lastWateredOn, lastWateredOn: T, snoozedTo: null })
  const ids = (xs: { id: string }[]) => xs.map((x) => x.id)
  const season = { id: 'cur', number: 6, startDate: '2026-11-20', recruitStart: '2026-10-01' }

  const srcs = [
    mk('seed', '2026-11-05', { seed: season, lastWateredOn: '2026-12-06' }), // 씨앗 고정, 오늘
    mk('late3', '2026-11-03', { lastWateredOn: '2026-12-03' }), // 12-06, 3일 지남
    mk('late1', '2026-11-01', { lastWateredOn: '2026-12-05' }), // 12-08
    mk('todayOld', '2026-11-02', { lastWateredOn: '2026-12-06' }), // 오늘
    mk('todayNew', '2026-11-04', { lastWateredOn: null }), // 기록 없음 → 오늘
    mk('future', '2026-11-01', { lastWateredOn: '2026-12-08' }), // 12-11, 대상 아님
  ]
  const expected = ['seed', 'late3', 'late1', 'todayOld', 'todayNew']

  it('처음 열었을 때: 씨앗 고정 → 대상이 된 날 → 등록일', () => {
    expect(ids(careOrder(server(srcs), T))).toEqual(expected)
  })

  it('어느 카드에 물을 줘도 낙관적 목록·서버가 다시 그린 목록·새로 연 목록의 순서가 처음과 같다', () => {
    for (const target of expected) {
      const before = server(srcs)
      const optimistic = before.map((p) => (p.id === target ? afterWatering(p, T) : p))
      const redrawn = server(srcs.map((s) => (s.id === target ? wateredSrc(s) : s)))
      expect(ids(careOrder(optimistic, T))).toEqual(expected)
      expect(ids(careOrder(redrawn, T))).toEqual(expected)
    }
  })

  it('여러 개를 차례로 줘도 순서가 그대로(전부 준 뒤 포함)', () => {
    let cur = srcs
    for (const target of ['late1', 'todayNew', 'seed', 'late3', 'todayOld']) {
      cur = cur.map((s) => (s.id === target ? wateredSrc(s) : s))
      expect(ids(careOrder(server(cur), T))).toEqual(expected)
    }
  })

  it('물 줄 날이 아닌데 오늘 미리 준 식물은 오늘 대상이 된 것으로 본다', () => {
    const early = mk('early', '2026-10-01', { lastWateredOn: '2026-12-08' }) // 12-11이었음
    const list = [...srcs, early]
    const optimistic = server(list).map((p) => (p.id === 'early' ? afterWatering(p, T) : p))
    const redrawn = server(list.map((s) => (s.id === 'early' ? wateredSrc(s) : s)))
    // 오늘 그룹 안에서 등록일이 가장 이르다
    const want = ['seed', 'late3', 'late1', 'early', 'todayOld', 'todayNew']
    expect(ids(careOrder(optimistic, T))).toEqual(want)
    expect(ids(careOrder(redrawn, T))).toEqual(want)
  })

  it('careDueOn: 오늘 안 줬으면 다음 물 줄 날, 오늘 줬으면 전 기록 + 간격(없으면 오늘)', () => {
    expect(careDueOn({ nextWateringDate: '2026-12-06', wateredToday: false }, null, 3, T)).toBe('2026-12-06')
    expect(careDueOn({ nextWateringDate: '2026-12-12', wateredToday: true }, '2026-12-03', 3, T)).toBe('2026-12-06')
    expect(careDueOn({ nextWateringDate: '2026-12-12', wateredToday: true }, null, 3, T)).toBe(T)
  })

  it('E7: 다음 차례가 같은 날짜로 겹쳐도 낙관적 대사와 서버 대사가 같다(등록일 순)', () => {
    // x(늦게 등록)는 오늘, 간격 3 → 물 주면 12-12. y(먼저 등록)는 원래 12-12(간격 4). 물 주기 전 목록은 x가 앞
    const list = [mk('x', '2026-11-10', { lastWateredOn: '2026-12-06' }), mk('y', '2026-11-01', { lastWateredOn: '2026-12-08', waterIntervalDays: 4 })]
    const before = server(list)
    expect(ids(before)).toEqual(['x', 'y'])
    const optimistic = before.map((p) => (p.id === 'x' ? afterWatering(p, T) : p))
    const redrawn = server(list.map((s) => (s.id === 'x' ? wateredSrc(s) : s)))
    expect(careDoctorLine(redrawn, T, 'x')).toBe('오늘 돌봄 끝! 🎉 3일 뒤는 y 차례예요.')
    expect(careDoctorLine(manageOrder(optimistic), T, 'x')).toBe(careDoctorLine(redrawn, T, 'x'))
    // 자리 그대로 넘기면(고치기 전) x가 나왔다
    expect(careDoctorLine(optimistic, T, 'x')).toBe('오늘 돌봄 끝! 🎉 3일 뒤는 x 차례예요.')
  })
})

describe('lastWateredLabel', () => {
  it('기록 없음', () => expect(lastWateredLabel(null, T)).toBe('물 준 기록 없음'))
  it('오늘', () => expect(lastWateredLabel(T, T)).toBe('오늘 물 줬어요'))
  it('N일 전', () => {
    expect(lastWateredLabel('2026-12-08', T)).toBe('마지막 물 1일 전')
    expect(lastWateredLabel('2026-11-29', T)).toBe('마지막 물 10일 전')
  })
  it('달·해가 바뀌어도', () => expect(lastWateredLabel('2026-12-30', '2027-01-02')).toBe('마지막 물 3일 전'))
})

describe('dayAfterLabel', () => {
  it('내일·모레·N일 뒤', () => {
    expect(dayAfterLabel('2026-12-10', T)).toBe('내일')
    expect(dayAfterLabel('2026-12-11', T)).toBe('모레')
    expect(dayAfterLabel('2026-12-12', T)).toBe('3일 뒤')
    expect(dayAfterLabel('2027-01-01', '2026-12-31')).toBe('내일')
  })
  it('오늘이거나 지난 날은 오늘', () => {
    expect(dayAfterLabel(T, T)).toBe('오늘')
    expect(dayAfterLabel('2026-12-01', T)).toBe('오늘')
  })
})

describe('careDoctorLine', () => {
  describe('준 식물 0', () => {
    it('남은 1개: 받침 없는 별명 → 가', () => {
      expect(careDoctorLine([p('바지')], T, null)).toBe('바지가 목말라 보여요! 오늘 챙겨 볼까요?')
    })
    it('남은 1개: 받침 있는 별명 → 이', () => {
      expect(careDoctorLine([p('바질')], T, null)).toBe('바질이 목말라 보여요! 오늘 챙겨 볼까요?')
    })
    it('남은 1개: 한글로 끝나지 않는 별명 → 가', () => {
      expect(careDoctorLine([p('몬스테라2')], T, null)).toBe('몬스테라2가 목말라 보여요! 오늘 챙겨 볼까요?')
      expect(careDoctorLine([p('Basil')], T, null)).toBe('Basil가 목말라 보여요! 오늘 챙겨 볼까요?')
    })
    it('남은 2개: 랑/이랑, 이/가', () => {
      expect(careDoctorLine([p('맨드라미'), p('바질')], T, null)).toBe('맨드라미랑 바질이 목말라 보여요! 오늘 같이 챙겨 볼까요?')
      expect(careDoctorLine([p('바질'), p('토마토')], T, null)).toBe('바질이랑 토마토가 목말라 보여요! 오늘 같이 챙겨 볼까요?')
    })
    it('남은 3개 이상: 외 n개', () => {
      expect(careDoctorLine([p('바질'), p('토마토'), p('상추')], T, null)).toBe('바질 외 2개가 목말라 보여요! 오늘 같이 챙겨 볼까요?')
      expect(careDoctorLine([p('바질'), p('토마토'), p('상추'), p('고추')], T, null)).toBe(
        '바질 외 3개가 목말라 보여요! 오늘 같이 챙겨 볼까요?',
      )
    })
    it('대상이 아닌 식물은 세지 않는다', () => {
      expect(careDoctorLine([later('로즈마리', '2026-12-10'), p('바질')], T, null)).toBe('바질이 목말라 보여요! 오늘 챙겨 볼까요?')
    })
  })

  describe('준 식물 있고 남은 것도 있음', () => {
    it('justWateredId 없으면 준 식물 중 첫 번째, 남은 1개', () => {
      expect(careDoctorLine([watered('맨드라미'), watered('상추'), p('바질')], T, null)).toBe(
        '맨드라미 확인 완료! 시원해졌대요 💧 바질도 부탁해요.',
      )
    })
    it('justWateredId가 준 식물이면 그 식물', () => {
      const x = watered('상추')
      expect(careDoctorLine([watered('맨드라미'), x, p('바질')], T, x.id)).toBe('상추 확인 완료! 시원해졌대요 💧 바질도 부탁해요.')
    })
    it('justWateredId가 대상이 아니면 준 식물 중 첫 번째', () => {
      const other = later('로즈마리', '2026-12-10')
      expect(careDoctorLine([other, watered('맨드라미'), p('바질')], T, other.id)).toBe(
        '맨드라미 확인 완료! 시원해졌대요 💧 바질도 부탁해요.',
      )
      expect(careDoctorLine([watered('맨드라미'), p('바질')], T, 'nope')).toBe('맨드라미 확인 완료! 시원해졌대요 💧 바질도 부탁해요.')
    })
    it('남은 2개 이상: 외 n개도', () => {
      expect(careDoctorLine([watered('맨드라미'), p('바질'), p('토마토')], T, null)).toBe(
        '맨드라미 확인 완료! 시원해졌대요 💧 바질 외 1개도 부탁해요.',
      )
      expect(careDoctorLine([watered('맨드라미'), p('바질'), p('토마토'), p('상추')], T, null)).toBe(
        '맨드라미 확인 완료! 시원해졌대요 💧 바질 외 2개도 부탁해요.',
      )
    })
  })

  describe('대상이 있고 모두 줌', () => {
    it('다음 차례: 가장 이른 날, 내일은', () => {
      expect(careDoctorLine([watered('맨드라미', '2026-12-12'), later('바질', '2026-12-10')], T, null)).toBe(
        '오늘 돌봄 끝! 🎉 내일은 바질 차례예요.',
      )
    })
    it('모레는 / N일 뒤는', () => {
      expect(careDoctorLine([watered('맨드라미', '2026-12-11')], T, null)).toBe('오늘 돌봄 끝! 🎉 모레는 맨드라미 차례예요.')
      expect(careDoctorLine([watered('맨드라미', '2026-12-14')], T, null)).toBe('오늘 돌봄 끝! 🎉 5일 뒤는 맨드라미 차례예요.')
    })
    it('같은 날이면 입력 순서', () => {
      expect(careDoctorLine([watered('맨드라미', '2026-12-12'), watered('바질', '2026-12-12')], T, null)).toBe(
        '오늘 돌봄 끝! 🎉 3일 뒤는 맨드라미 차례예요.',
      )
    })
    it('today 뒤의 식물이 없으면 앞 문장만', () => {
      // 비정상 입력(물 줬는데 다음 날이 오늘)도 꼬리 없이
      expect(careDoctorLine([p('바질', { isDue: true, wateredToday: true, nextWateringDate: T })], T, null)).toBe('오늘 돌봄 끝! 🎉')
    })
  })

  describe('대상 0개', () => {
    it('다음 차례가 있으면', () => {
      expect(careDoctorLine([later('바질', '2026-12-13'), later('토마토', '2026-12-10')], T, null)).toBe(
        '오늘은 물 줄 식물이 없어요. 내일은 토마토 차례예요.',
      )
      expect(careDoctorLine([later('바질', '2026-12-11')], T, null)).toBe('오늘은 물 줄 식물이 없어요. 모레는 바질 차례예요.')
    })
    it('식물이 없으면 앞 문장만', () => {
      expect(careDoctorLine([], T, null)).toBe('오늘은 물 줄 식물이 없어요.')
    })
  })
})
