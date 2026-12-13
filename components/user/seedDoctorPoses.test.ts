import { describe, expect, it } from "vitest";
import { careSituation, SEED_DOCTOR_POSES, SEED_DOCTOR_SITUATIONS, seedDoctorBoxWidth } from "./seedDoctorPoses";

const today = "2026-12-09";
const p = (id: string, nextWateringDate: string, wateredToday = false) => ({
  id,
  nickname: id,
  nextWateringDate,
  isDue: !wateredToday && nextWateringDate <= today,
  wateredToday,
});

describe("careSituation", () => {
  it("오늘 대상이 없으면 careNone", () => {
    expect(careSituation([], today)).toBe("careNone");
    expect(careSituation([p("a", "2026-12-11")], today)).toBe("careNone");
  });
  it("오늘 물 줄 식물만 남으면 careDue", () => {
    expect(careSituation([p("a", today), p("b", "2026-12-12")], today)).toBe("careDue");
  });
  it("물 줄 날이 지난 식물이 남으면 careOverdue(오늘 것과 섞여도)", () => {
    expect(careSituation([p("a", today), p("b", "2026-12-07")], today)).toBe("careOverdue");
  });
  it("지난 식물에 물을 주면 오늘 것만 남아 careDue로", () => {
    expect(careSituation([p("a", today), p("b", "2026-12-16", true)], today)).toBe("careDue");
  });
  it("대상이 있고 모두 주면 careAllDone", () => {
    expect(careSituation([p("a", "2026-12-12", true), p("b", "2026-12-20")], today)).toBe("careAllDone");
  });
});

describe("설정 표", () => {
  it("모든 상황이 있는 포즈를 가리킨다", () => {
    for (const pose of Object.values(SEED_DOCTOR_SITUATIONS)) expect(SEED_DOCTOR_POSES[pose]).toBeDefined();
  });
  it("고정 폭은 상황들 포즈 중 가장 넓은 비율", () => {
    // thumbsup 506/615가 careAllDone·careOverdue·careDue·careNone 중 가장 넓다
    expect(seedDoctorBoxWidth(["careAllDone", "careOverdue", "careDue", "careNone"], 80)).toBe(Math.ceil((506 / 615) * 80));
  });
});
