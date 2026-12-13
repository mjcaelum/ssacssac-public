// 피드 탭 화면 상태 ↔ FeedQuery ↔ URL 쿼리. 서버 page와 클라이언트 FeedView가 같이 쓴다.
import { SPECIES_QUERY_MAX } from "@/lib/domain/constants";
import type { FeedQuery, FeedSort } from "@/types/contracts";

/** season = 시즌 번호(시즌 필터일 때만 의미가 있다) */
export type FeedState = { filter: "all" | "popular" | "season"; season: number; week: number; sort: FeedSort; species: string | null };

export function toQuery(s: FeedState): FeedQuery {
  if (s.filter === "popular") return { filter: "popular", species: s.species };
  if (s.filter === "season") return { filter: "season", season: s.season, week: s.week, sort: s.sort };
  return { filter: "all", sort: s.sort, species: s.species };
}

/** 기본값은 빼고 쓴다: /feed, /feed?filter=season&season=5&week=3, /feed?species=맨드라미&sort=popular */
export function toSearch(s: FeedState): string {
  const p = new URLSearchParams();
  if (s.filter !== "all") p.set("filter", s.filter);
  // 시즌 번호는 최신 시즌이어도 쓴다: 새 시즌이 시작돼도 복사한 주소가 같은 시즌을 가리키게
  if (s.filter === "season") {
    p.set("season", String(s.season));
    p.set("week", String(s.week));
  }
  if (s.filter !== "season" && s.species) p.set("species", s.species);
  if (s.filter !== "popular" && s.sort === "popular") p.set("sort", "popular");
  const q = p.toString();
  return q ? `?${q}` : "";
}

type SeasonFilter = { seasonNumber: number; currentWeek: number };

/** URL 쿼리 → 화면 상태. 이상한 값은 기본값으로(시즌은 목록에 없으면 최신 시즌, 목록이 비면 전체. 주차는 1~그 시즌의 currentWeek) */
export function fromSearch(sp: Record<string, string | string[] | undefined>, seasons: SeasonFilter[]): FeedState {
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  const filter = one(sp.filter);
  const season = seasons.find((s) => s.seasonNumber === Number(one(sp.season))) ?? seasons[0];
  const week = Number(one(sp.week));
  return {
    filter: filter === "popular" ? "popular" : filter === "season" && season ? "season" : "all",
    season: season?.seasonNumber ?? 0,
    week: season && Number.isInteger(week) && week >= 1 && week <= season.currentWeek ? week : (season?.currentWeek ?? 1),
    sort: one(sp.sort) === "popular" ? "popular" : "latest",
    species: one(sp.species)?.trim().slice(0, SPECIES_QUERY_MAX) || null,
  };
}
