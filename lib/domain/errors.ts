// Supabase(DB) 오류 → 화면 오류 코드. 순수 함수. 모르는 오류를 throw할지 다른 코드로 바꿀지는 부르는 쪽이 정한다.
import type { ErrorCode } from '../../types/contracts'

// DB가 raise exception '<코드>'로 돌려주는 오류(P0001 message)
const DB_CODES: ReadonlySet<string> = new Set<ErrorCode>([
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'NOT_FOUND',
  'INVALID_INPUT',
  'GROUP_LIMIT',
  'GROUP_FULL',
  'SPECIES_REQUIRED',
  'GROUP_CLOSED',
  'GROUP_BANNED',
  'NOT_MEMBER',
  'LEADER_ONLY',
  'LEADER_CANNOT_LEAVE',
  'CAPACITY_TOO_SMALL',
  'BOARD_LIMIT',
  'BOARD_LOCKED',
  'ACTIVITY_CLOSED',
])

/**
 * Supabase 오류 → 화면 오류 코드. 모르는 오류는 null(호출한 쪽이 throw).
 * 23505(중복)는 그 자리의 뜻을 호출한 쪽이 정한다(duplicate). 예: 신고 두 번 → ALREADY_REPORTED
 */
export function dbErrorCode(e: { code?: string; message?: string }, duplicate?: ErrorCode): ErrorCode | null {
  if (e.message && DB_CODES.has(e.message)) return e.message as ErrorCode
  if (e.code === '23505') return duplicate ?? null
  if (e.code === '23514' || e.code === '22P02' || e.code === '23503') return 'INVALID_INPUT'
  return null
}

/** RPC·트리거가 raise한 메시지가 codes 중 하나면 그 코드, 아니면(오류 없음 포함) null */
export function raisedCode<C extends ErrorCode>(e: { message?: string } | null | undefined, codes: readonly C[]): C | null {
  const m = e?.message
  return m !== undefined && (codes as readonly string[]).includes(m) ? (m as C) : null
}
