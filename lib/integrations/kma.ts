// 기상청 단기예보(getVilageFcst) 응답 해석과 수집. 네트워크 호출(fetchGridTemps)만 부수효과가 있고 나머지는 순수 함수다.
export type DayTemps = { tmin: number | null; tmax: number | null }
export type WeatherRow = { region_code: string; date: string; tmin: number; tmax: number }

const ENDPOINT = 'https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getVilageFcst'

type Item = { fcstDate?: string; category?: string; fcstValue?: string }

/** 응답 JSON에서 날짜(YYYYMMDD)별 TMN·TMX를 뽑는다. resultCode가 00이 아니면 던진다. */
export function parseVilageFcst(json: unknown): Map<string, DayTemps> {
  const res = (json as { response?: { header?: { resultCode?: string; resultMsg?: string }; body?: { items?: { item?: Item[] } } } })
    ?.response
  const code = res?.header?.resultCode
  if (code !== '00') throw new Error(`기상청 오류 ${code ?? '?'}: ${res?.header?.resultMsg ?? '응답 형식이 다릅니다'}`)
  const out = new Map<string, DayTemps>()
  for (const it of res?.body?.items?.item ?? []) {
    if ((it.category !== 'TMN' && it.category !== 'TMX') || !it.fcstDate) continue
    const v = Number(it.fcstValue)
    if (it.fcstValue == null || it.fcstValue === '' || !Number.isFinite(v)) continue
    const day = out.get(it.fcstDate) ?? { tmin: null, tmax: null }
    if (it.category === 'TMN') day.tmin = v
    else day.tmax = v
    out.set(it.fcstDate, day)
  }
  return out
}

/** 기상청 오늘(KST) 날짜 'YYYY-MM-DD'의 최저·최고가 둘 다 있을 때만 행으로 만든다(빈 값으로 이전 값을 덮어쓰지 않기 위해). */
export function toWeatherRows(
  regionCodes: string[],
  temps: Map<string, DayTemps>,
  today: string,
): WeatherRow[] {
  const t = temps.get(today.replaceAll('-', ''))
  if (!t || t.tmin == null || t.tmax == null) return []
  return regionCodes.map((region_code) => ({ region_code, date: today, tmin: t.tmin as number, tmax: t.tmax as number }))
}

export type Grid = { nx: number; ny: number; regionCodes: string[] }

/** 같은 격자의 동네를 묶는다. */
export function groupByGrid(regions: { code: string; nx: number; ny: number }[]): Grid[] {
  const m = new Map<string, Grid>()
  for (const r of regions) {
    const k = `${r.nx},${r.ny}`
    const g = m.get(k) ?? { nx: r.nx, ny: r.ny, regionCodes: [] }
    g.regionCodes.push(r.code)
    m.set(k, g)
  }
  return [...m.values()]
}

/**
 * 격자마다 fetchOne을 부르고(동시 limit개), 실패한 격자는 failures에 모아 나머지는 계속한다.
 */
export async function collectWeather(
  grids: Grid[],
  today: string,
  fetchOne: (nx: number, ny: number) => Promise<Map<string, DayTemps>>,
  limit = 8,
): Promise<{ rows: WeatherRow[]; failures: { nx: number; ny: number; reason: string }[] }> {
  const rows: WeatherRow[] = []
  const failures: { nx: number; ny: number; reason: string }[] = []
  let next = 0
  const worker = async () => {
    while (next < grids.length) {
      const g = grids[next++]
      try {
        const r = toWeatherRows(g.regionCodes, await fetchOne(g.nx, g.ny), today)
        if (r.length === 0) failures.push({ nx: g.nx, ny: g.ny, reason: '오늘 최저·최고 값 없음' })
        else rows.push(...r)
      } catch (e) {
        failures.push({ nx: g.nx, ny: g.ny, reason: e instanceof Error ? e.message : String(e) })
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, grids.length) }, worker))
  return { rows, failures }
}

/**
 * 발표 0200 자료 한 격자 조회. 서비스 키는 공공데이터포털의 "일반 인증키(Decoding)"를 쓴다(이미 %로 인코딩돼 있으면 풀어서 쓴다).
 * baseDate: 'YYYYMMDD'(서울). 0200 발표 자료에 그날 TMN·TMX가 모두 들어 있다.
 */
export async function fetchGridTemps(serviceKey: string, baseDate: string, nx: number, ny: number): Promise<Map<string, DayTemps>> {
  const key = serviceKey.includes('%') ? decodeURIComponent(serviceKey) : serviceKey
  const qs = new URLSearchParams({
    serviceKey: key, pageNo: '1', numOfRows: '1000', dataType: 'JSON',
    base_date: baseDate, base_time: '0200', nx: String(nx), ny: String(ny),
  })
  const res = await fetch(`${ENDPOINT}?${qs}`, { cache: 'no-store', signal: AbortSignal.timeout(15_000) })
  if (!res.ok) throw new Error(`기상청 HTTP ${res.status}`)
  const body = await res.text()
  let json: unknown
  try { json = JSON.parse(body) } catch { throw new Error('기상청 응답이 JSON이 아닙니다(인증키 오류는 XML로 올 수 있음)') }
  return parseVilageFcst(json)
}
