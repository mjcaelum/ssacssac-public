// 배열 도우미. 순수 함수.

/** size개씩 자른 조각들(순서 그대로). 빈 배열이면 [] */
export function chunk<T>(arr: readonly T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size))
  return out
}

/** key별 개수. key가 null·undefined인 것은 세지 않는다 */
export function countBy<T>(items: readonly T[], key: (x: T) => string | null | undefined): Map<string, number> {
  const out = new Map<string, number>()
  for (const x of items) {
    const k = key(x)
    if (k != null) out.set(k, (out.get(k) ?? 0) + 1)
  }
  return out
}
