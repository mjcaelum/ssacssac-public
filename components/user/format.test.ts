import { describe, expect, it } from "vitest";
import { dotDate, josa, monthDayKo, monthDot, monthDotAt, weekdayOf } from "./format";

describe("format", () => {
  it("josa", () => {
    expect(josa("맨드라미", "을", "를")).toBe("맨드라미를");
    expect(josa("바질", "은", "는")).toBe("바질은");
    expect(josa("abc", "은", "는")).toBe("abc는");
  });
  it("dates", () => {
    expect(monthDot("2026-01-05")).toBe("1.5");
    expect(monthDayKo("2026-11-08")).toBe("11월 8일");
    expect(monthDotAt("2026-11-20T15:30:00Z")).toBe("11.21"); // 서울 0:30
  });
  it("점 날짜는 두 자리", () => {
    expect(dotDate("2026-01-05")).toBe("2026.01.05");
    expect(dotDate(null)).toBe("상시");
  });
  it("요일", () => {
    expect(weekdayOf("2026-11-28")).toBe("토");
  });
});
