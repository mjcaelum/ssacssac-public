import { describe, expect, it } from 'vitest'
import {
  activitySubline,
  boardsLeft,
  canCreateGroup,
  canDeleteInGroup,
  closesAt,
  groupPostMenu,
  daysTogether,
  isActivityOpen,
  mergePinnedNotices,
} from './groups'
import { dbErrorCode, raisedCode } from './errors'
import { groupCreateSchema, reportSchema } from './schemas'

describe('소모임 만들기 2개 제한', () => {
  it('운영 중 모임장 모임 0·1개면 만들 수 있고 2개면 못 만든다', () => {
    expect(canCreateGroup(0)).toBe(true)
    expect(canCreateGroup(1)).toBe(true)
    expect(canCreateGroup(2)).toBe(false)
  })
  it('입력: 이름 2~20, 소개 1~100, 정원 5~50', () => {
    const base = { speciesId: '11111111-1111-4111-8111-111111111111', name: '장싹싹모임', intro: '같이 키워요', coverPath: 'users/u/groups/a.jpg', coverCrop: null, capacity: 20 }
    expect(groupCreateSchema.safeParse(base).success).toBe(true)
    expect(groupCreateSchema.safeParse({ ...base, name: '장' }).success).toBe(false)
    expect(groupCreateSchema.safeParse({ ...base, name: '가'.repeat(21) }).success).toBe(false)
    expect(groupCreateSchema.safeParse({ ...base, intro: ' ' }).success).toBe(false)
    expect(groupCreateSchema.safeParse({ ...base, capacity: 4 }).success).toBe(false)
    expect(groupCreateSchema.safeParse({ ...base, capacity: 51 }).success).toBe(false)
  })
  it('커버 영역: null 허용, 0≤x·y≤1, 0.1≤size≤1, min(x, y) + size ≤ 1', () => {
    const base = { speciesId: '11111111-1111-4111-8111-111111111111', name: '장싹싹모임', intro: '같이 키워요', coverPath: 'users/u/groups/a.jpg', capacity: 20 }
    const ok = (coverCrop: unknown) => groupCreateSchema.safeParse({ ...base, coverCrop }).success
    expect(ok(null)).toBe(true)
    expect(ok({ x: 0.1, y: 0.1, size: 0.8 })).toBe(true)
    expect(ok({ x: 0.6, y: 0, size: 1 })).toBe(true) // 가로 사진: 세로는 꽉 차고 가로로 옮김
    expect(ok(undefined)).toBe(false)
    expect(ok({ x: 0.1, y: 0.1, size: 0.05 })).toBe(false)
    expect(ok({ x: -0.1, y: 0, size: 0.5 })).toBe(false)
    expect(ok({ x: 0.5, y: 0.5, size: 0.6 })).toBe(false) // 어느 축으로도 사진 밖
  })
})

describe('닫기 7일', () => {
  it('닫은 시각 + 7일에 지워진다', () => {
    expect(closesAt(null)).toBeNull()
    expect(closesAt('2026-11-28T03:00:00.000Z')).toBe('2026-12-05T03:00:00.000Z')
  })
  it('함께한 날: 만든 날 D+0', () => {
    expect(daysTogether('2026-11-20', '2026-11-20')).toBe(0)
    expect(daysTogether('2026-11-20', '2026-11-28')).toBe(8)
  })
})

describe('게시판 한도 4', () => {
  it('처음(자유게시판·가입인사)에는 2개 더, 4개면 0', () => {
    expect(boardsLeft(2)).toBe(2)
    expect(boardsLeft(4)).toBe(0)
    expect(boardsLeft(5)).toBe(0)
  })
  it('DB BOARD_LIMIT·BOARD_LOCKED는 그대로 코드로', () => {
    expect(dbErrorCode({ code: 'P0001', message: 'BOARD_LIMIT' })).toBe('BOARD_LIMIT')
    expect(dbErrorCode({ code: 'P0001', message: 'BOARD_LOCKED' })).toBe('BOARD_LOCKED')
  })
})

describe('신고 중복', () => {
  it('같은 대상 두 번째 신고(23505) → ALREADY_REPORTED', () => {
    expect(dbErrorCode({ code: '23505', message: 'duplicate key value' }, 'ALREADY_REPORTED')).toBe('ALREADY_REPORTED')
  })
  it('중복 뜻을 안 주면 모르는 오류(null → throw)', () => {
    expect(dbErrorCode({ code: '23505', message: 'duplicate key value' })).toBeNull()
    expect(dbErrorCode({ code: '08006', message: 'connection failure' })).toBeNull()
  })
  it('raisedCode: 고른 코드만 그대로, 그 밖·오류 없음은 null', () => {
    expect(raisedCode({ message: 'NOT_SHIPPED' }, ['NOT_SHIPPED', 'NO_APPLICATION'])).toBe('NOT_SHIPPED')
    expect(raisedCode({ message: 'FORBIDDEN' }, ['NOT_SHIPPED'])).toBeNull()
    expect(raisedCode(null, ['NOT_SHIPPED'])).toBeNull()
    expect(raisedCode({}, ['NOT_SHIPPED'])).toBeNull()
  })
  it('이유는 6개 중 하나, 대상 type 3개', () => {
    const id = '11111111-1111-4111-8111-111111111111'
    expect(reportSchema.safeParse({ target: { type: 'group_post', id }, reason: 'off_topic' }).success).toBe(true)
    expect(reportSchema.safeParse({ target: { type: 'post', id }, reason: 'off_topic' }).success).toBe(false)
    expect(reportSchema.safeParse({ target: { type: 'comment', id }, reason: 'ad' }).success).toBe(false)
    expect(reportSchema.safeParse({ target: { type: 'post', id }, reason: 'spam' }).success).toBe(false)
  })
})

describe('전체 게시판 공지 고정(mergePinnedNotices, QA V6 F4)', () => {
  const p = (id: string) => ({ id })
  const pinned = [p('n2'), p('n1')]
  it('첫 쪽: 공지를 맨 위에, 아래 목록에서는 같은 공지를 뺀다(오래된 공지 n0은 제자리)', () => {
    const page = [p('a'), p('n2'), p('b'), p('n0')]
    expect(mergePinnedNotices(page, pinned, { boardId: null, hasNotice: true, firstPage: true }).map((r) => r.id)).toEqual([
      'n2', 'n1', 'a', 'b', 'n0',
    ])
  })
  it('다음 쪽: 공지를 다시 고정하지 않고, 고정한 공지만 뺀다', () => {
    const page = [p('c'), p('n1'), p('n0')]
    expect(mergePinnedNotices(page, pinned, { boardId: null, hasNotice: true, firstPage: false }).map((r) => r.id)).toEqual(['c', 'n0'])
  })
  it('게시판을 골랐거나 공지 게시판이 없으면 그대로', () => {
    const page = [p('n2'), p('a')]
    expect(mergePinnedNotices(page, pinned, { boardId: 'b1', hasNotice: true, firstPage: true })).toBe(page)
    expect(mergePinnedNotices(page, [], { boardId: null, hasNotice: false, firstPage: true })).toBe(page)
  })
})

describe('환경활동', () => {
  it('진행 중 = 노출 중이고 모집 시작 ≤ 오늘 ≤ 모집 끝(없으면 상시)', () => {
    const a = { visible: true, recruitStart: '2026-11-20', recruitEnd: null as string | null }
    expect(isActivityOpen(a, '2026-11-28')).toBe(true)
    expect(isActivityOpen({ ...a, recruitEnd: '2026-11-28' }, '2026-11-28')).toBe(true)
    expect(isActivityOpen({ ...a, recruitEnd: '2026-11-27' }, '2026-11-28')).toBe(false)
    expect(isActivityOpen({ ...a, visible: false }, '2026-11-28')).toBe(false)
  })
  it('모집 전(모집 시작이 오늘보다 뒤)은 진행 중이 아니다(D22), 시작 당일부터 진행 중', () => {
    const a = { visible: true, recruitStart: '2026-12-01', recruitEnd: '2026-12-10' }
    expect(isActivityOpen(a, '2026-11-30')).toBe(false)
    expect(isActivityOpen(a, '2026-12-01')).toBe(true)
  })
  it('아래 줄: 이름 · M월 D일', () => {
    expect(activitySubline({ title: '토요 텃밭 나눔장터', startsOn: '2026-11-30' })).toBe('토요 텃밭 나눔장터 · 11월 30일')
    expect(activitySubline({ title: '상시 줍깅', startsOn: null })).toBe('상시 줍깅')
  })
})

describe('모임 글 메뉴·삭제 입구 (GroupPostMenu·GroupPostView·GroupBoardPosts 규칙)', () => {
  const cases = [
    // isMine, isLeader, closed → edit, profile/report, delete, any
    [true, false, false, true, false, true, true],
    [true, true, false, true, false, true, true],
    [true, false, true, false, false, false, false],
    [true, true, true, false, false, false, false],
    [false, true, false, false, true, true, true],
    [false, false, false, false, true, false, true],
    [false, true, true, false, true, false, true],
    [false, false, true, false, true, false, true],
  ] as const
  it.each(cases)('내 글 %s · 모임장 %s · 닫힘 %s', (isMine, isLeader, closed, edit, other, del, any) => {
    const v = { isMine, isLeader, closed }
    expect(groupPostMenu(v)).toEqual({ edit, profile: other, report: other, delete: del, any })
    expect(canDeleteInGroup(v)).toBe(del)
    // 화면의 ⋯ 조건 !(closed && isMine)과 같다
    expect(groupPostMenu(v).any).toBe(!(closed && isMine))
  })
})
