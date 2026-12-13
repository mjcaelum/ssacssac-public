// 소모임·환경활동 순수 계산(설계서 9·10장, 01-erd 6장). 같은 규칙을 DB 트리거·RPC가 한 번 더 막는다.
import { GROUP_BOARDS_CUSTOM_MAX, GROUP_CLOSED_KEEP_DAYS, GROUPS_LED_MAX } from './constants'
import { diffDays } from './dates'

/** 모임 만들기: 모임장인 운영 중 모임이 2개 미만일 때만(닫은 모임은 세지 않음) */
export function canCreateGroup(openLedCount: number): boolean {
  return openLedCount < GROUPS_LED_MAX
}

/** 닫힌 모임이 지워지는 시각 = 닫은 시각 + 7일. 열린 모임은 null */
export function closesAt(closedAt: string | null): string | null {
  return closedAt ? new Date(Date.parse(closedAt) + GROUP_CLOSED_KEEP_DAYS * 86_400_000).toISOString() : null
}

/** 함께한 날 D+N, 만든 날 = D+0 (서울 날짜) */
export function daysTogether(createdOn: string, today: string): number {
  return Math.max(0, diffDays(createdOn, today))
}

/** 게시판 관리 "N개 더 만들 수 있어요" (직접 만든 게시판 기준, 자유게시판·가입인사 포함) */
export function boardsLeft(customCount: number): number {
  return Math.max(0, GROUP_BOARDS_CUSTOM_MAX - customCount)
}

/** 환경활동 진행 중 = 노출 중이고 모집 시작 ≤ 오늘 ≤ 모집 끝(없으면 상시). 모집 전은 사용자에게 안 보인다(mj 결정 D22) */
export function isActivityOpen(a: { visible: boolean; recruitStart: string; recruitEnd: string | null }, today: string): boolean {
  return a.visible && a.recruitStart <= today && (a.recruitEnd === null || today <= a.recruitEnd)
}

/** 홈 List/My Group 아래 줄: "토요 텃밭 나눔장터 · 11월 30일"(날짜 없으면 이름만) */
export function activitySubline(a: { title: string; startsOn: string | null }): string {
  if (!a.startsOn) return a.title
  const [, m, d] = a.startsOn.split('-').map(Number)
  return `${a.title} · ${m}월 ${d}일`
}

/**
 * M-C-02 전체 게시판 쪽 합치기(QA V6 F4): 공지 게시판이 있으면 첫 쪽 맨 위에 최신 공지(pinned)를 고정하고,
 * 모든 쪽 목록에서 그 공지만 뺀다. 게시판을 고른 목록이나 공지 게시판이 없으면 page 그대로
 */
export function mergePinnedNotices<T extends { id: string }>(
  page: T[],
  pinned: T[],
  o: { boardId: string | null; hasNotice: boolean; firstPage: boolean },
): T[] {
  if (o.boardId || !o.hasNotice) return page
  const pinnedIds = new Set(pinned.map((p) => p.id))
  return [...(o.firstPage ? pinned : []), ...page.filter((p) => !pinnedIds.has(p.id))]
}

/** 모임 글·댓글을 보는 사람: 내 것인가, 모임장인가, 닫힌 모임인가 */
type GroupItemViewer = { isMine: boolean; isLeader: boolean; closed: boolean }

/** 글·댓글 삭제 입구: 본인 또는 모임장, 열린 모임만(서버는 RLS가 같은 규칙으로 막는다) */
export function canDeleteInGroup(v: GroupItemViewer): boolean {
  return (v.isMine || v.isLeader) && !v.closed
}

/**
 * M-C-02·M-C-09 글 ⋯ 메뉴 항목. 내 글: 수정(열린 모임만). 남의 글: 작성자 프로필 보기·신고하기(닫힌 모임도).
 * 삭제는 canDeleteInGroup. any = 보일 항목이 하나라도 있는가(없으면 ⋯을 두지 않는다 = 닫힌 모임의 내 글)
 */
export function groupPostMenu(v: GroupItemViewer): { edit: boolean; profile: boolean; report: boolean; delete: boolean; any: boolean } {
  const edit = v.isMine && !v.closed
  const other = !v.isMine
  const del = canDeleteInGroup(v)
  return { edit, profile: other, report: other, delete: del, any: edit || other || del }
}
