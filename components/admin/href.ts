/**
 * 운영자 목록 화면의 주소 만들기. 값이 null·undefined·false·"" 이면 뺀다. 객체에 넣은 순서대로 쿼리를 만들고, 비면 path만 돌려준다.
 * 예: adminHref("/admin/feed", { tab: "comments", q: "물" }) → "/admin/feed?tab=comments&q=%EB%AC%BC"
 */
export function adminHref(path: string, params: Record<string, string | number | null | undefined | false>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== null && v !== undefined && v !== false && v !== "") p.set(k, String(v));
  }
  const s = p.toString();
  return s ? `${path}?${s}` : path;
}
