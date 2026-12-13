import { describe, expect, it } from "vitest";
import { fromSearch, toQuery, toSearch } from "./feedState";

// 최신 시즌 먼저(getFeedHeader 순서). 끝난 시즌의 currentWeek는 8
const seasons = [
  { seasonNumber: 6, currentWeek: 3 },
  { seasonNumber: 5, currentWeek: 8 },
];

describe("feedState", () => {
  it("기본값은 전체·최신순, 쿼리 없음", () => {
    const s = fromSearch({}, seasons);
    expect(s).toEqual({ filter: "all", season: 6, week: 3, sort: "latest", species: null });
    expect(toSearch(s)).toBe("");
    expect(toQuery(s)).toEqual({ filter: "all", sort: "latest", species: null });
  });
  it("season 없는 예전 링크 ?filter=season&week=2는 최신 시즌으로", () => {
    const s = fromSearch({ filter: "season", week: "2" }, seasons);
    expect(toQuery(s)).toEqual({ filter: "season", season: 6, week: 2, sort: "latest" });
    expect(toSearch(s)).toBe("?filter=season&season=6&week=2");
  });
  it("지난 시즌을 고르면 8주차까지 허용", () => {
    const s = fromSearch({ filter: "season", season: "5", week: "8" }, seasons);
    expect(toQuery(s)).toEqual({ filter: "season", season: 5, week: 8, sort: "latest" });
    expect(toSearch(s)).toBe("?filter=season&season=5&week=8");
  });
  it("없는 시즌 번호는 최신 시즌, 주차는 고른 시즌 기준으로 검사", () => {
    expect(fromSearch({ filter: "season", season: "2", week: "8" }, seasons)).toMatchObject({ season: 6, week: 3 });
    expect(fromSearch({ filter: "season", season: "abc" }, seasons)).toMatchObject({ season: 6, week: 3 });
  });
  it("지금 주차보다 큰 주차·시즌 없음은 기본값으로", () => {
    expect(fromSearch({ filter: "season", week: "9" }, seasons).week).toBe(3);
    expect(fromSearch({ filter: "season", week: "2" }, []).filter).toBe("all");
  });
  it("정렬은 전체에서만, 종류는 전체·인기에서 주소에 남는다(인기 정렬 없음)", () => {
    const s = fromSearch({ species: " 맨드라미 ", sort: "popular" }, seasons);
    expect(toSearch(s)).toBe("?species=%EB%A7%A8%EB%93%9C%EB%9D%BC%EB%AF%B8&sort=popular");
    expect(toQuery({ ...s, filter: "popular" })).toEqual({ filter: "popular", species: "맨드라미" });
    expect(toSearch({ ...s, filter: "popular" })).toBe("?filter=popular&species=%EB%A7%A8%EB%93%9C%EB%9D%BC%EB%AF%B8");
    expect(toSearch({ ...s, filter: "season" })).toBe("?filter=season&season=6&week=3&sort=popular");
  });
});
