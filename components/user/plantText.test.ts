import { describe, expect, it } from "vitest";
import { dueLabel } from "./plantText";

describe("plantText", () => {
  it("dueLabel", () => {
    expect(dueLabel("2026-11-22", "2026-11-22")).toBe("오늘");
    expect(dueLabel("2026-11-20", "2026-11-22")).toBe("오늘");
    expect(dueLabel("2026-11-23", "2026-11-22")).toBe("내일");
    expect(dueLabel("2026-12-02", "2026-11-22")).toBe("10일 뒤");
  });
});
