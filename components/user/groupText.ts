// 소모임·환경활동 화면이 같이 쓰는 날짜 문구. 날짜는 서버가 준 Asia/Seoul 날짜(YYYY-MM-DD)를 그대로 읽는다.
// 요일·점 날짜(WEEKDAYS·weekdayOf·dotDate)는 format.ts
import { dateParts } from "./format";

/** "2026-11-30" → "11월 30일 토요일" (함께 해요 카드) */
export function activityDateLabel(date: string | null): string {
  if (!date) return "상시";
  const { m, d, w } = dateParts(date);
  return `${m}월 ${d}일 ${w}요일`;
}
