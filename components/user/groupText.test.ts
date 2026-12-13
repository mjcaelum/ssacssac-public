import { describe, expect, it } from "vitest";
import { activityDateLabel } from "./groupText";

describe("groupText", () => {
  it("함께 해요 날짜는 요일까지", () => {
    expect(activityDateLabel("2026-11-30")).toBe("11월 30일 월요일");
    expect(activityDateLabel("2026-11-28")).toBe("11월 28일 토요일");
    expect(activityDateLabel(null)).toBe("상시");
  });
});
