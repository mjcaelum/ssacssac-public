// 사용자 화면이 같이 쓰는 날짜 표기·조사(groupText·plantText에서 옮김, REFACTOR R-F-14). 날짜 계산은 lib/domain 함수만 쓴다.
// 날짜 문자열은 서버가 준 Asia/Seoul 날짜(YYYY-MM-DD)를 그대로 읽는다. 운영자 화면 표기는 components/admin/format.ts(따로 둔다).
import { toSeoulDate } from "../../lib/domain/dates"; // 상대 경로: vitest에 @ 별칭이 없다

export const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** 'YYYY-MM-DD' → 요일 한 글자 "토" */
export const weekdayOf = (date: string) => WEEKDAYS[new Date(`${date.slice(0, 10)}T00:00:00Z`).getUTCDay()];

/** 'YYYY-MM-DD' → 연·월·일 숫자와 요일 한 글자 */
export function dateParts(date: string) {
  const [y, m, d] = date.slice(0, 10).split("-").map(Number);
  return { y, m, d, w: weekdayOf(date) };
}

/** "2026-11-29" → "2026.11.29" (환경활동 목록, 모임 정보 만든 날) */
export function dotDate(date: string | null): string {
  if (!date) return "상시";
  const { y, m, d } = dateParts(date);
  return `${y}.${String(m).padStart(2, "0")}.${String(d).padStart(2, "0")}`;
}

/** 'YYYY-MM-DD' → "1.5". 사용자 화면의 짧은 날짜는 전부 이 표기(0을 채우지 않음) */
export const monthDot = (date: string) => `${+date.slice(5, 7)}.${+date.slice(8, 10)}`;
/** ISO 시각 → 서울 날짜 "1.5"(배송 현황 날짜, 멤버 가입일) */
export const monthDotAt = (iso: string) => monthDot(toSeoulDate(iso));
/** 'YYYY-MM-DD' → "11월 20일" */
export const monthDayKo = (date: string) => `${+date.slice(5, 7)}월 ${+date.slice(8, 10)}일`;

export { josa } from "@/lib/domain/josa";
