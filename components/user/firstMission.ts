// 첫 미션 온보딩(FM, docs/onboarding-first-mission-spec.md 3·4장): 미션 문구, 카드 행이 여는 곳, 완료 안내, "카드에서 들어왔다" 표시.
// 코치마크는 ?coach=<미션> 쿼리로 띄우고(Coachmark), 완료 안내는 카드에서 시작한 미션이 끝났을 때만 띄운다(MissionGuide).
import type { MissionId, PlantCard } from "@/types/contracts";

export const MISSIONS: readonly { id: MissionId; label: string; coach: string }[] = [
  { id: "registerPlant", label: "내 식물 등록하기", coach: "여기를 눌러 키우는 식물을 등록해 보세요" },
  { id: "water", label: "물 주기", coach: "물을 줬다면 여기를 눌러 주세요" },
  { id: "firstRecord", label: "첫 기록 남기기", coach: "오늘 식물 모습을 사진과 함께 남겨 볼까요?" },
  { id: "cheer", label: "이웃 기록 응원하기", coach: "마음에 드는 기록에 응원을 보내 보세요" },
];

/** 펼친 카드의 씨앗 박사 말풍선(CARE 2026-12-09, 6059:14415): 아직 안 한 첫 미션(MISSIONS 순서)에 따라 */
const NEXT_STEP: Record<MissionId, string> = {
  registerPlant: "먼저 식물부터 등록해 볼까요?",
  water: "먼저 물부터 줘 볼까요?",
  firstRecord: "이번엔 첫 기록을 남겨 볼까요?",
  cheer: "이웃 기록에 응원도 보내 볼까요?",
};

export function missionBubble(completed: Record<MissionId, boolean>): string {
  const next = MISSIONS.find((m) => !completed[m.id]);
  return next ? `하나씩 해 보면 싹싹을 다 알게 돼요. ${NEXT_STEP[next.id]}` : "미션을 모두 마쳤어요. 싹싹을 마음껏 즐겨 주세요.";
}

export const coachText =(id: string | null) => MISSIONS.find((m) => m.id === id)?.coach ?? null;

/**
 * 미션 행이 여는 곳. track = 완료 안내를 기다릴 미션(식물이 없어 물 주기를 등록으로 보내면 registerPlant).
 * 물 주기: 홈에 물 주기 버튼이 없으므로(HM8) 오늘 아직 물 안 준 첫 식물 상세의 "물 줬어요", 모두 오늘 줬으면 코치마크 없이 첫 식물 상세
 * (꺼진 버튼을 비추지 않게, QA F1), 식물이 없으면 관리 탭(코치마크 1). 기록: 식물이 없으면 기록하기 화면으로 바로.
 */
export function missionHref(id: MissionId, plants: Pick<PlantCard, "id" | "wateredToday">[]): { href: string; track: MissionId } {
  switch (id) {
    case "registerPlant":
      return { href: "/manage?coach=registerPlant", track: id };
    case "water": {
      const target = plants.find((p) => !p.wateredToday);
      if (target) return { href: `/plants/${target.id}?coach=water`, track: id };
      if (plants[0]) return { href: `/plants/${plants[0].id}`, track: id };
      return { href: "/manage?coach=registerPlant", track: "registerPlant" };
    }
    case "firstRecord":
      return { href: plants.length > 0 ? "/home?coach=firstRecord" : "/posts/new", track: id };
    case "cheer":
      return { href: "/feed?coach=cheer", track: id };
  }
}

export type Guide = { text: string; tabs: string[]; autoClose: boolean; at?: string };

/** 완료 안내 문구와 강조할 탭(4장). 기록: 나만 보기면 MY만, 직접 입력한 식물이면 식물 상세 문장을 뺀다 */
export function missionGuide(id: MissionId, opts: { isPrivate?: boolean; customPlant?: boolean } = {}): Guide {
  switch (id) {
    case "registerPlant":
      return { text: "등록한 식물은 홈과 관리 탭에 모여요. 물 줄 날도 제가 챙길게요.", tabs: ["/home", "/manage"], autoClose: false };
    case "water":
      return { text: "다음 물 줄 날이 정해졌어요. 식물을 누르면 물 주기 기록을 볼 수 있어요.", tabs: ["/manage"], autoClose: true };
    case "firstRecord": {
      const head = opts.isPrivate ? "방금 쓴 기록은 MY에 모였어요." : "방금 쓴 기록은 피드와 MY에 올라갔어요.";
      return {
        text: opts.customPlant ? head : `${head} 이 식물 상세에도 모여요.`,
        tabs: opts.isPrivate ? ["/my"] : ["/feed", "/my"],
        autoClose: true,
      };
    }
    case "cheer":
      return { text: "응원은 그 사람에게 알림으로 가요. 마음에 드는 싹싹이는 이웃으로 추가해 보세요.", tabs: ["/home"], autoClose: false };
  }
}

// "카드에서 들어왔다": 화면을 옮겨 다녀도(관리 → 식물 추가 → 저장, 피드 → 상세) 남게 sessionStorage 키 하나로 둔다
const FROM_CARD = "fm-from-card";
export const GUIDE_EVENT = "fm-guide";

export function startFromCard(id: MissionId) {
  try {
    sessionStorage.setItem(FROM_CARD, id);
  } catch {}
}

/** 코치마크를 대상 말고 다른 곳(어두운 곳·Esc)으로 닫으면 카드 흐름을 그만둔 것으로 보고 지운다(QA F3: 나중에 카드 없이 해도 완료 안내가 뜨던 문제) */
export function clearFromCard() {
  try {
    sessionStorage.removeItem(FROM_CARD);
  } catch {}
}

/**
 * 액션 결과의 missionDone이 카드에서 시작한 미션이면 완료 안내를 띄우고 true(그 화면의 토스트는 생략).
 * at = 저장 뒤 옮겨 갈 경로(그 화면에 도착하면 보인다)
 */
export function notifyMissionDone(done: MissionId | undefined, opts: { isPrivate?: boolean; customPlant?: boolean; at?: string } = {}): boolean {
  if (!done) return false;
  try {
    if (sessionStorage.getItem(FROM_CARD) !== done) return false;
    sessionStorage.removeItem(FROM_CARD);
  } catch {
    return false;
  }
  window.dispatchEvent(new CustomEvent<Guide>(GUIDE_EVENT, { detail: { ...missionGuide(done, opts), at: opts.at } }));
  return true;
}

/** 코치마크 말풍선 자리: 대상이 화면 아래쪽 절반이면 위에, 아니면 아래에 gap만큼 띄운다 */
export function bubblePosition(rect: { top: number; bottom: number }, viewportH: number, gap = 12): { top: number } | { bottom: number } {
  return (rect.top + rect.bottom) / 2 > viewportH / 2 ? { bottom: viewportH - rect.top + gap } : { top: rect.bottom + gap };
}
