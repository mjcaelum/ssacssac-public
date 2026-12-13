// 게시물 화면들이 같이 쓰는 표시 문구.
import { todaySeoul, toSeoulDate } from "../../lib/domain/dates"; // 상대 경로: vitest에 @ 별칭이 없다
import { monthDayKo, monthDot } from "./format";

/** 올린 시각 → "방금 전" / "N분 전" / "N시간 전" / "N일 전" / "11.2" (7일 넘으면 날짜, 해가 다르면 "2025.11.02") */
export function timeAgo(iso: string, now: Date = new Date()): string {
  const at = new Date(iso);
  const min = Math.floor((now.getTime() - at.getTime()) / 60000);
  if (min < 1) return "방금 전";
  if (min < 60) return `${min}분 전`;
  if (min < 60 * 24) return `${Math.floor(min / 60)}시간 전`;
  if (min < 60 * 24 * 7) return `${Math.floor(min / 1440)}일 전`;
  const date = toSeoulDate(iso);
  return date.slice(0, 4) === todaySeoul(now).slice(0, 4) ? monthDot(date) : date.replaceAll("-", ".");
}

// 시즌 이름 표기 네 가지는 의도한 차이다(설계서 487줄). 운영자 화면의 "5기"는 components/admin/format.ts
/** 태그·칩처럼 짧은 자리: "시즌5" */
export const seasonTag = (n: number) => `시즌${n}`;
/** 피드 필터·프로필·문장: "시즌 5" */
export const seasonName = (n: number) => `시즌 ${n}`;
/** 확성기 배너 시즌 안내·신청 확인(M-LG-02)·신청 정보(M-LG-04): "씨앗의 숲 5기" */
export const campaignName = (n: number) => `씨앗의 숲 ${n}기`;

/** 홈 시즌 사이 "다음 시즌 안내" 두 줄(HomeNotice). 운영자 시즌 폼 미리보기도 같은 문구를 쓴다 */
export const nextSeasonText = (seasonNumber: number, recruitStart: string) => ({
  text: `${campaignName(seasonNumber)} · 다음 시즌 안내`,
  sub: `${monthDayKo(recruitStart)}부터 신청을 받아요`,
});

/** 작성자 주소: 내 글이면 MY, 아니면 그 사람 피드(M-FD-05) */
export const profileHref = (userId: string, mine: boolean) => (mine ? "/my" : `/users/${userId}`);
