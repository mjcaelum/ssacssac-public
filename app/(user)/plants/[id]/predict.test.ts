import { describe, expect, it } from "vitest";
import { predict } from "./predict";

const today = "2026-11-22";
const base = {
  nextWateringDate: "2026-11-21",
  isDue: true,
  wateredToday: false,
  intervalDays: 3,
  wateredDates: ["2026-11-18", "2026-11-15"],
};

describe("predict", () => {
  it("물 줬어요: 오늘이 켜지고 다음 날 = 오늘 + 간격", () => {
    const s = predict(base, { kind: "water" }, today);
    expect(s.wateredDates).toEqual(["2026-11-22", "2026-11-18", "2026-11-15"]);
    expect(s).toMatchObject({ nextWateringDate: "2026-11-25", isDue: false, wateredToday: true });  });
  it("아직 축축해요: max(next, today) + 1", () => {
    expect(predict(base, { kind: "snooze" }, today)).toMatchObject({ nextWateringDate: "2026-11-23", isDue: false });
  });
  it("물 주기 수정: 더하고 빼서 다시 계산", () => {
    const s = predict(base, { kind: "save", add: ["2026-11-20"], remove: ["2026-11-18"] }, today);
    expect(s.wateredDates).toEqual(["2026-11-20", "2026-11-15"]);
    expect(s).toMatchObject({ nextWateringDate: "2026-11-23", isDue: false, wateredToday: false });
  });
  it("다 지우면 오늘 물을 주세요", () => {
    expect(predict(base, { kind: "save", add: [], remove: base.wateredDates }, today)).toMatchObject({ nextWateringDate: today, isDue: true });
  });
});
