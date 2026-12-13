// 식물 화면들이 같이 쓰는 표시 문구. 날짜 계산은 lib/domain 함수만 쓴다. 날짜 표기·조사(monthDot·monthDayKo·josa)는 format.ts
import { diffDays } from "../../lib/domain/dates"; // 상대 경로: vitest에 @ 별칭이 없다
import type { Location, SeedTag, SpeciesOption } from "@/types/contracts";

export const LOCATION_LABEL: Record<Location, string> = {
  indoor: "실내",
  window: "창가",
  veranda: "베란다",
  outdoor: "실외",
};

/** 다음 물 줄 날 → "오늘"(지난 날도, 05 Q6) / "내일" / "N일 뒤" */
export function dueLabel(next: string, today: string): string {
  const d = diffDays(today, next);
  if (d <= 0) return "오늘";
  return d === 1 ? "내일" : `${d}일 뒤`;
}

/** 종류 검색 줄 설명 "물 N일마다 · 최저~최고°C"(기온이 없으면 물만) */
export const speciesDetail = (s: SpeciesOption) =>
  [`물 ${s.waterIntervalDays}일마다`, s.tempMin != null && s.tempMax != null ? `${s.tempMin}~${s.tempMax}°C` : null].filter(Boolean).join(" · ");

/** 목록·카드의 시즌 태그(진행 중 = 연한 초록, 지난 = 회색). 주차는 식물 상세에서만 */
export const seasonTagTone = (tag: SeedTag) => (tag.tone === "active" ? "brand" : "grey") as "brand" | "grey";
