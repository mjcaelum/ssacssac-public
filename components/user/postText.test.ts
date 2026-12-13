import { describe, expect, it } from "vitest";
import { campaignName, nextSeasonText, profileHref, seasonName, seasonTag, timeAgo } from "./postText";

describe("postText", () => {
  const now = new Date("2026-11-22T12:00:00+09:00");
  it("timeAgo", () => {
    expect(timeAgo("2026-11-22T11:59:40+09:00", now)).toBe("방금 전");
    expect(timeAgo("2026-11-22T11:20:00+09:00", now)).toBe("40분 전");
    expect(timeAgo("2026-11-22T09:30:00+09:00", now)).toBe("2시간 전");
    expect(timeAgo("2026-11-19T12:00:00+09:00", now)).toBe("3일 전");
    expect(timeAgo("2026-11-01T23:30:00+09:00", now)).toBe("11.1");
    expect(timeAgo("2025-12-31T23:30:00+09:00", now)).toBe("2025.12.31");
  });
  it("시즌 이름 표기 세 가지는 리팩토링 전 문자열과 같다", () => {
    expect(seasonTag(5)).toBe("시즌5");
    expect(seasonName(5)).toBe("시즌 5");
    expect(campaignName(5)).toBe("씨앗의 숲 5기");
    expect(`${seasonName(5)} 참여 중`).toBe("시즌 5 참여 중");
  });
  it("nextSeasonText", () => {
    expect(nextSeasonText(6, "2027-03-02")).toEqual({ text: "씨앗의 숲 6기 · 다음 시즌 안내", sub: "3월 2일부터 신청을 받아요" });
  });
  it("profileHref", () => {
    expect(profileHref("u1", true)).toBe("/my");
    expect(profileHref("u1", false)).toBe("/users/u1");
  });
});
