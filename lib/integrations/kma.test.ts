import { describe, expect, it } from 'vitest'
import { collectWeather, groupByGrid, parseVilageFcst, toWeatherRows } from './kma'

// 공식 활용가이드의 응답 구조(response.header/body.items.item[], fcstValue는 문자열)를 따른 예시. 실제 호출로 받은 값이 아니다.
const item = (fcstDate: string, fcstTime: string, category: string, fcstValue: string) =>
  ({ baseDate: '20261122', baseTime: '0200', category, fcstDate, fcstTime, fcstValue, nx: 60, ny: 127 })
const ok = (items: unknown[]) => ({
  response: { header: { resultCode: '00', resultMsg: 'NORMAL_SERVICE' }, body: { dataType: 'JSON', items: { item: items }, pageNo: 1, numOfRows: 1000, totalCount: items.length } },
})
const sample = ok([
  item('20261122', '0300', 'TMP', '4'),
  item('20261122', '0600', 'TMN', '-1.0'),
  item('20261122', '1500', 'TMX', '9.0'),
  item('20261123', '0600', 'TMN', '0.0'),
  item('20261123', '1500', 'TMX', '11.0'),
])

describe('parseVilageFcst', () => {
  it('날짜별 TMN·TMX만 뽑는다(영하 포함)', () => {
    const m = parseVilageFcst(sample)
    expect(m.get('20261122')).toEqual({ tmin: -1, tmax: 9 })
    expect(m.get('20261123')).toEqual({ tmin: 0, tmax: 11 })
  })
  it('resultCode가 00이 아니면 던진다', () => {
    expect(() => parseVilageFcst({ response: { header: { resultCode: '03', resultMsg: 'NO_DATA' } } })).toThrow('03')
  })
  it('items가 비어도 던지지 않는다', () => {
    expect(parseVilageFcst({ response: { header: { resultCode: '00' }, body: { items: '' } } }).size).toBe(0)
  })
})

describe('toWeatherRows', () => {
  it('오늘 TMN·TMX가 모두 있으면 동네마다 행을 만든다', () => {
    expect(toWeatherRows(['11110', '11140'], parseVilageFcst(sample), '2026-11-22')).toEqual([
      { region_code: '11110', date: '2026-11-22', tmin: -1, tmax: 9 },
      { region_code: '11140', date: '2026-11-22', tmin: -1, tmax: 9 },
    ])
  })
  it('한쪽이라도 없으면 행을 만들지 않는다', () => {
    const m = parseVilageFcst(ok([item('20261122', '1500', 'TMX', '9.0')]))
    expect(toWeatherRows(['11110'], m, '2026-11-22')).toEqual([])
  })
})

describe('collectWeather', () => {
  const grids = groupByGrid([
    { code: 'a', nx: 60, ny: 127 }, { code: 'b', nx: 60, ny: 127 }, { code: 'c', nx: 1, ny: 1 }, { code: 'd', nx: 2, ny: 2 },
  ])
  it('같은 격자는 한 번만 부른다', () => expect(grids).toHaveLength(3))
  it('실패한 격자가 있어도 나머지를 저장한다', async () => {
    const calls: string[] = []
    const r = await collectWeather(grids, '2026-11-22', async (nx, ny) => {
      calls.push(`${nx},${ny}`)
      if (nx === 1) throw new Error('boom')
      return parseVilageFcst(sample)
    })
    expect(calls).toHaveLength(3)
    expect(r.rows.map((x) => x.region_code).sort()).toEqual(['a', 'b', 'd'])
    expect(r.failures).toEqual([{ nx: 1, ny: 1, reason: 'boom' }])
  })
})
