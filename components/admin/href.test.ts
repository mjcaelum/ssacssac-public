import { describe, expect, it } from "vitest";
import { adminHref } from "./href";

// 리팩터 전 각 화면의 href 함수가 만들던 주소를 그대로 고정한다(순서 포함).
describe("adminHref", () => {
  it("비면 path만", () => {
    expect(adminHref("/admin/feed", { tab: undefined, q: "", cursor: undefined })).toBe("/admin/feed");
  });
  it("신청 명단: season이 늘 앞, q → matched → page(2쪽부터)", () => {
    const page = (n?: number) => (n && n > 1 ? n : undefined);
    expect(adminHref("/admin/applicants", { season: "s1", q: "", matched: null, page: page(1) })).toBe("/admin/applicants?season=s1");
    expect(adminHref("/admin/applicants", { season: "s1", q: "김", matched: "0", page: page(3) })).toBe("/admin/applicants?season=s1&q=%EA%B9%80&matched=0&page=3");
  });
  it("배송: season → stage → q", () => {
    expect(adminHref("/admin/delivery", { season: "s1", stage: "shipped", q: "1234" })).toBe("/admin/delivery?season=s1&stage=shipped&q=1234");
  });
  it("피드: tab → q → cursor", () => {
    expect(adminHref("/admin/feed", { tab: "reports", q: "a b", cursor: "c1" })).toBe("/admin/feed?tab=reports&q=a+b&cursor=c1");
  });
  it("식물 정보: filter → q → page → id", () => {
    expect(adminHref("/admin/species", { filter: "seed", q: "", page: 2, id: "x" })).toBe("/admin/species?filter=seed&page=2&id=x");
  });
  it("false·0 아닌 숫자 처리", () => {
    expect(adminHref("/p", { a: false, b: 0 })).toBe("/p?b=0");
  });
});
