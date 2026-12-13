import { describe, expect, it } from "vitest";
import { wateringStrip } from "./wateringStrip";

describe("wateringStrip", () => {
  it("오른쪽 끝 = 다음 물 줄 날, 과거로 이어짐", () => {
    const s = wateringStrip({ nextWateringDate: "2026-11-25", wateredDates: [] }, "2026-11-22", 7);
    expect(s.map((d) => d.date)).toEqual(["2026-11-25", "2026-11-24", "2026-11-23", "2026-11-22", "2026-11-21", "2026-11-20", "2026-11-19"]);
    expect(s[0]).toMatchObject({ isNext: true, isToday: false });
    expect(s.find((d) => d.isToday)?.date).toBe("2026-11-22");
  });
  it("밀린 경우 끝은 오늘, 지난 다음 날도 표시", () => {
    const s = wateringStrip({ nextWateringDate: "2026-11-21", wateredDates: ["2026-11-18"] }, "2026-11-22", 5);
    expect(s[0]).toMatchObject({ date: "2026-11-22", isToday: true, isNext: false });
    expect(s[1]).toMatchObject({ date: "2026-11-21", isNext: true });
    expect(s.filter((d) => d.watered).map((d) => d.date)).toEqual(["2026-11-18"]);
  });
  it("오늘이 다음 날이면 두 표시 다", () => {
    expect(wateringStrip({ nextWateringDate: "2026-11-22", wateredDates: [] }, "2026-11-22", 1)[0]).toMatchObject({ isToday: true, isNext: true });
  });
  it("월이 바뀌는 구간도 하루씩 이어짐", () => {
    const s = wateringStrip({ nextWateringDate: "2026-12-02", wateredDates: [] }, "2026-11-29", 4);
    expect(s.map((d) => d.date)).toEqual(["2026-12-02", "2026-12-01", "2026-11-30", "2026-11-29"]);
  });
});
