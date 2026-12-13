// 모든 날짜는 Asia/Seoul의 'YYYY-MM-DD' 문자열. 문자열 비교가 곧 날짜 비교다.
const seoulFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function todaySeoul(now: Date = new Date()): string {
  return seoulFormat.format(now)
}

export function toSeoulDate(iso: string): string {
  return todaySeoul(new Date(iso))
}

const DAY_MS = 86_400_000
const toUtcMs = (date: string) => Date.parse(`${date}T00:00:00Z`)

export function addDays(date: string, days: number): string {
  return new Date(toUtcMs(date) + days * DAY_MS).toISOString().slice(0, 10)
}

/** b - a (일) */
export function diffDays(a: string, b: string): number {
  return Math.round((toUtcMs(b) - toUtcMs(a)) / DAY_MS)
}
