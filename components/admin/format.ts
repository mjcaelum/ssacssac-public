import { ADMIN_PAGE } from "@/lib/domain/constants";
import { STAGES } from "@/lib/domain/delivery";
import type { Stage } from "@/types/contracts";

export const stageLabel: Record<Stage, string> = {
  confirmed: "신청 확인됨",
  preparing: "발송 준비 중",
  shipped: "발송 완료",
  received: "받았어요",
};

export const stages: readonly Stage[] = STAGES;

/** "2027-04-05" → "2027.04.05" */
export const dotDate = (d: string) => d.slice(0, 10).replaceAll("-", ".");

/** ISO 시각 → 서울 날짜 "11.20" (피드 표) */
export const seoulShortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", month: "2-digit", day: "2-digit" }).replace(/\.\s*/g, ".").replace(/\.$/, "");

/** "2026-11-17" 또는 ISO 시각 → "11.17" (배송 표) */
/** 목록 마지막 쪽(최소 1) */
export const lastPageOf = (total: number) => Math.max(1, Math.ceil(total / ADMIN_PAGE));

export const shortDate = (d: string | null) => (d ? d.slice(5, 10).replace("-", ".") : "-");
