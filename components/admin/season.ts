import type { SeasonListItem, SeasonListPhase } from "@/types/contracts";

export const phaseLabel: Record<SeasonListPhase, string> = {
  upcoming: "준비 중",
  active: "진행 중",
  ended: "종료",
};

/** page의 searchParams에서 문자열 값 하나 꺼내기(배열이면 없는 값) */
export const pickParam = (sp: Record<string, string | string[] | undefined>) => (k: string) => (typeof sp[k] === "string" ? sp[k] : undefined);

/** "11.16 ~ 11.22" (A-CT-01 기간) */
export const weekPeriod = (w: { startsOn: string; endsOn: string }) => `${w.startsOn.slice(5).replace("-", ".")} ~ ${w.endsOn.slice(5).replace("-", ".")}`;

/** 오늘이 든 주차, 시즌 밖이면 1주차(A-CT-01·02가 처음 고르는 주차). ?week=가 올바르면 그것 */
export function pickWeek(weeks: { week: number; startsOn: string; endsOn: string }[], today: string, asked?: string): number {
  const n = Number(asked);
  if (weeks.some((w) => w.week === n)) return n;
  return weeks.find((w) => w.startsOn <= today && today <= w.endsOn)?.week ?? 1;
}

/**
 * ?season=이 없거나 모르는 값이면 진행 중 시즌, 없으면 준비 중(모집 중 포함) 시즌 중 가장 이른 것, 그것도 없으면 가장 최근 시즌 (02-contracts 8장).
 * shortcut: 목록 값에 모집 시작일이 없어 '준비 중' 중 번호가 가장 작은 시즌을 모집 중으로 본다. 목록에 recruitStart가 생기면 오늘 기준으로 바꾼다.
 */
export function resolveSeason<T extends Pick<SeasonListItem, "id" | "phase" | "number">>(seasons: T[], id?: string | null): T | undefined {
  const upcoming = seasons.filter((s) => s.phase === "upcoming").sort((a, b) => a.number - b.number)[0];
  return seasons.find((s) => s.id === id) ?? seasons.find((s) => s.phase === "active") ?? upcoming ?? seasons[0];
}
