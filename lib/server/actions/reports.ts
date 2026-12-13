'use server'
// M-C-07 신고하기. 신고한 사람이 누군지는 상대에게 알리지 않고(알림 없음), 신고 행은 운영자만 읽는다.
// 대상 확인(있는지·볼 수 있는지·내 것인지)과 group_id는 DB 트리거 reports_guard가 정한다.
import { fail, type ReportReason, type ReportTargetType, type Result } from '@/types/contracts'
import { reportSchema } from '@/lib/domain/schemas'
import { failFrom } from '../errors'
import { userSession } from '../session'

/** 같은 대상은 한 사람이 한 번만(ALREADY_REPORTED). 내 것은 INVALID_INPUT, 없거나 못 보는 대상은 NOT_FOUND */
export async function reportTarget(target: { type: ReportTargetType; id: string }, reason: ReportReason): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  const parsed = reportSchema.safeParse({ target, reason })
  if (!parsed.success) return fail('INVALID_INPUT')
  const { error } = await s.supabase.from('reports').insert({
    reporter_id: s.uid,
    target_type: parsed.data.target.type,
    target_id: parsed.data.target.id,
    reason: parsed.data.reason,
  })
  if (error) return failFrom('reportTarget', error, 'ALREADY_REPORTED')
  return { ok: true }
}
