import 'server-only'
import { fail, type ErrorCode } from '@/types/contracts'
import { dbErrorCode } from '@/lib/domain/errors'

/** DB 오류 → fail. 모르는 오류는 throw(화면 guard가 "잠시 뒤 다시" 안내) */
export function failFrom(where: string, error: { code?: string; message: string }, duplicate?: ErrorCode) {
  const code = dbErrorCode(error, duplicate)
  if (!code) throw new Error(`${where}: ${error.message}`)
  return fail(code)
}
