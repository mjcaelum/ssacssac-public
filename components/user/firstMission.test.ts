import { describe, expect, it } from "vitest";
import { bubblePosition, missionBubble, missionGuide, missionHref } from "./firstMission";

const plant = (id: string, isDue: boolean, wateredToday = false) => ({ id, isDue, wateredToday });

describe("missionHref", () => {
  it("물 주기: 오늘 물 안 준 첫 식물 상세, 식물이 없으면 관리 탭 등록", () => {
    expect(missionHref("water", [plant("a", false), plant("b", true)])).toEqual({ href: "/plants/a?coach=water", track: "water" });
    // 오늘 이미 물 준 식물은 건너뛰고, 모두 줬으면 코치마크 없이 상세로(꺼진 버튼을 비추지 않게)
    expect(missionHref("water", [plant("a", true, true), plant("b", true)])).toEqual({ href: "/plants/b?coach=water", track: "water" });
    expect(missionHref("water", [plant("a", true, true)])).toEqual({ href: "/plants/a", track: "water" });
    expect(missionHref("water", [])).toEqual({ href: "/manage?coach=registerPlant", track: "registerPlant" });
  });
  it("첫 기록: 식물이 없으면 기록하기 화면으로 바로", () => {
    expect(missionHref("firstRecord", []).href).toBe("/posts/new");
    expect(missionHref("firstRecord", [plant("a", false)]).href).toBe("/home?coach=firstRecord");
  });
});

describe("missionGuide", () => {
  it("기록: 나만 보기는 MY만, 직접 입력한 식물은 식물 상세 문장을 뺀다", () => {
    expect(missionGuide("firstRecord").tabs).toEqual(["/feed", "/my"]);
    expect(missionGuide("firstRecord", { isPrivate: true })).toMatchObject({ tabs: ["/my"], text: "방금 쓴 기록은 MY에 모였어요. 이 식물 상세에도 모여요." });
    expect(missionGuide("firstRecord", { customPlant: true }).text).toBe("방금 쓴 기록은 피드와 MY에 올라갔어요.");
  });
});

describe("bubblePosition", () => {
  it("대상이 아래쪽이면 위에, 위쪽이면 아래에", () => {
    expect(bubblePosition({ top: 600, bottom: 648 }, 800)).toEqual({ bottom: 212 });
    expect(bubblePosition({ top: 60, bottom: 100 }, 800)).toEqual({ top: 112 });
  });
});

describe("missionBubble", () => {
  const done = (ids: string[]) =>
    Object.fromEntries(["registerPlant", "water", "firstRecord", "cheer"].map((id) => [id, ids.includes(id)])) as Record<
      "registerPlant" | "water" | "firstRecord" | "cheer",
      boolean
    >;
  it("아직 안 한 첫 미션(목록 순서)에 맞춰 문장을 고른다", () => {
    expect(missionBubble(done([]))).toBe("하나씩 해 보면 싹싹을 다 알게 돼요. 먼저 식물부터 등록해 볼까요?");
    expect(missionBubble(done(["registerPlant"]))).toBe("하나씩 해 보면 싹싹을 다 알게 돼요. 먼저 물부터 줘 볼까요?");
    expect(missionBubble(done(["registerPlant", "water"]))).toBe("하나씩 해 보면 싹싹을 다 알게 돼요. 이번엔 첫 기록을 남겨 볼까요?");
    // 순서를 건너뛰어도 남은 것 중 앞 순서
    expect(missionBubble(done(["water", "firstRecord"]))).toBe("하나씩 해 보면 싹싹을 다 알게 돼요. 먼저 식물부터 등록해 볼까요?");
    expect(missionBubble(done(["registerPlant", "water", "firstRecord"]))).toBe("하나씩 해 보면 싹싹을 다 알게 돼요. 이웃 기록에 응원도 보내 볼까요?");
  });
  it("모두 마치면 마무리 문장", () => {
    expect(missionBubble(done(["registerPlant", "water", "firstRecord", "cheer"]))).toBe("미션을 모두 마쳤어요. 싹싹을 마음껏 즐겨 주세요.");
  });
});
