'use server'
import { fail, type ApplicantInput, type CsvImportResult, type Result, type Stage } from '@/types/contracts'
import { pushStageChange } from '@/lib/server/push'
import { chunk } from '@/lib/domain/collections'
import { parseApplicantsCsv, type CsvLineError } from '@/lib/domain/csv'
import { applicantInputSchema, isUuid, stageSchema } from '@/lib/domain/schemas'
import { revalidateAdmin } from '../../revalidate'
import { adminOrNull } from '../../session'

// 모든 운영자 동작은 여기서 is_admin을 확인하고, 쓰기는 운영자 세션 + RLS(운영자 정책)로 한다. 이 폴더는 service role을 쓰지 않는다(배송 푸시는 lib/server/push.ts).

/**
 * A-AP-01 CSV 업로드. 오류 줄이 하나라도 있으면 아무것도 넣지 않고 오류 줄만 돌려준다(전부 아니면 전무).
 * 오류가 없으면 한 문장 upsert(원자적)로 (시즌, 번호) 기준 추가·갱신 후 이미 가입한 사용자와 매칭.
 */
export async function importApplicantsCsv(seasonId: string, csvText: string): Promise<Result<CsvImportResult>> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  const parsed = parseApplicantsCsv(csvText)
  if (!parsed) return fail('CSV_INVALID')

  const { data: season } = await supabase.from('seasons').select('id').eq('id', seasonId).maybeSingle()
  if (!season) return fail('NOT_FOUND')

  const names = [...new Set(parsed.rows.flatMap((r) => (r.speciesName ? [r.speciesName] : [])))]
  const { data: species } = names.length
    ? await supabase.from('plant_species').select('id, name').in('name', names)
    : { data: [] }
  const speciesId = new Map((species ?? []).map((sp) => [sp.name, sp.id]))
  const errors: CsvLineError[] = [...parsed.errors]
  for (const r of parsed.rows) {
    if (r.speciesName && !speciesId.has(r.speciesName))
      errors.push({ line: r.line, reason: `씨앗 종류 "${r.speciesName}"을(를) 식물 정보에서 찾을 수 없어요` })
  }
  if (errors.length > 0) return { ok: true, inserted: 0, updated: 0, errors: errors.sort((a, b) => a.line - b.line) }
  if (parsed.rows.length === 0) return { ok: true, inserted: 0, updated: 0, errors: [] }

  // 이미 있는 번호 = 갱신. URL 길이 때문에 200개씩 나눠 읽는다(읽기만 나눔, 쓰기는 한 번)
  const phones = parsed.rows.map((r) => r.phone)
  const existing = new Set<string>()
  for (const part of chunk(phones, 200)) {
    const { data, error } = await supabase.from('applications').select('phone').eq('season_id', seasonId).in('phone', part)
    if (error) return fail('CSV_INVALID')
    data.forEach((a) => existing.add(a.phone))
  }

  // stage·user_id는 건드리지 않는다
  const { error } = await supabase.from('applications').upsert(
    parsed.rows.map((r) => ({
      season_id: seasonId,
      name: r.name,
      phone: r.phone,
      species_id: r.speciesName ? speciesId.get(r.speciesName)! : null,
    })),
    { onConflict: 'season_id,phone' },
  )
  if (error) return fail('CSV_INVALID')
  await supabase.rpc('match_applications_for_season', { sid: seasonId })

  revalidateAdmin()
  const updated = phones.filter((p) => existing.has(p)).length
  return { ok: true, inserted: phones.length - updated, updated, errors: [] }
}

/**
 * A-AP-01 개별 추가·수정. 같은 시즌에 같은 번호가 있으면 PHONE_TAKEN.
 * 수정에서 phone이 없으면 번호는 그대로. 번호가 바뀌면 기존 매칭(user_id)을 풀고 아래에서 새 번호로 다시 매칭한다
 * (설계서·01-erd에 규칙 없음 → 옛 번호 주인이 남의 신청을 계속 보지 않게 하는 쪽).
 */
export async function saveApplicant(seasonId: string, input: ApplicantInput): Promise<Result> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  const parsed = applicantInputSchema.safeParse(input)
  if (!parsed.success) return fail('INVALID_INPUT')
  const { id, name, phone, speciesId } = parsed.data
  let row: { name: string; species_id: string | null; phone?: string; user_id?: null } = { name, species_id: speciesId }
  if (id && phone) {
    const { data: cur } = await supabase.from('applications').select('phone, stage').eq('id', id).eq('season_id', seasonId).maybeSingle()
    if (!cur) return fail('NOT_FOUND')
    // 받은 뒤 번호를 바꾸면 씨앗 식물은 예전 계정에 남고 신청만 넘어간다 (mj 결정 2026-11-22)
    if (cur.phone !== phone && cur.stage === 'received') return fail('PHONE_LOCKED')
    if (cur.phone !== phone) row = { ...row, phone, user_id: null }
  }
  const { data, error } = id
    ? await supabase.from('applications').update(row).eq('id', id).eq('season_id', seasonId).select('id')
    : await supabase.from('applications').insert({ ...row, phone: phone!, season_id: seasonId }).select('id')
  if (error) return fail(error.code === '23505' ? 'PHONE_TAKEN' : 'INVALID_INPUT')
  if (data.length === 0) return fail('NOT_FOUND')
  await supabase.rpc('match_applications_for_season', { sid: seasonId })
  revalidateAdmin()
  return { ok: true }
}

/**
 * A-AP-01 "연결 풀기"(2026-11-25). RPC가 user_id를 비우고 그 계정의 입력값을 지운 뒤 시즌 재매칭까지 한다.
 * 배송 단계·씨앗 식물은 그대로. 연결 안 된 행이면 아무것도 안 하고 ok.
 * linkedUserId = 화면이 본 연결 계정(ApplicantRow.linkedUserId). 지금 연결과 다르면 아무것도 안 하고 APPLICATION_CHANGED (QA TL F2).
 */
export async function unlinkApplicant(seasonId: string, id: string, linkedUserId: string): Promise<Result> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  if (!isUuid(id)) return fail('NOT_FOUND')
  if (!isUuid(linkedUserId)) return fail('INVALID_INPUT')
  // 다른 시즌의 행을 이 화면에서 풀지 않게 시즌도 맞춰 본다
  const { data: row, error: readError } = await supabase
    .from('applications')
    .select('id')
    .eq('id', id)
    .eq('season_id', seasonId)
    .maybeSingle()
  // 예상 못 한 DB 오류는 throw: 화면이 부를 때 감싸는 useAdminAction의 run/safely(components/admin/useAdminAction.ts)가 "잠시 뒤 다시 해 주세요"로 바꾼다 (QA TL N1)
  if (readError) throw new Error(`unlinkApplicant read: ${readError.message}`)
  if (!row) return fail('NOT_FOUND')
  const { data: done, error } = await supabase.rpc('unlink_application', { app_id: id, expected_user: linkedUserId })
  if (error?.code === '42501') return fail('FORBIDDEN')
  if (error?.code === 'P0002') return fail('NOT_FOUND')
  if (error) throw new Error(`unlink_application: ${error.message}`)
  if (!done) return fail('APPLICATION_CHANGED')
  revalidateAdmin()
  return { ok: true }
}

/** A-DL-01 일괄 변경. 받았어요 행과 이미 그 단계인 행은 건너뛴다. 알림은 DB 트리거가 만든다 */
export async function setStageBulk(ids: string[], stage: 'preparing' | 'shipped'): Promise<Result<{ updated: number }>> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  if (!['preparing', 'shipped'].includes(stage) || !Array.isArray(ids) || ids.length === 0) return fail('INVALID_INPUT')
  // 푸시용으로 변경 전 단계를 읽어 둔다
  const { data: before } = await supabase.from('applications').select('id, user_id, stage').in('id', ids)
  const { data, error } = await supabase
    .from('applications')
    .update({ stage })
    .in('id', ids)
    .not('stage', 'in', `(received,${stage})`)
    .select('id')
  if (error) return fail('INVALID_INPUT')
  revalidateAdmin()
  const changed = new Set(data.map((r) => r.id))
  await pushStageChange((before ?? []).filter((b) => changed.has(b.id)), stage)
  return { ok: true, updated: data.length }
}

/**
 * A-DL-01 단계 고치기. 뒤로 고치면 뒤 단계 시각은 DB 트리거가 비운다. 이미 만든 씨앗 식물은 그대로(05 Q12).
 * '받았어요'로는 고칠 수 없다: 씨앗 식물은 참여자의 mark_received만 만든다 (mj 결정 2026-11-23)
 */
export async function setStage(id: string, stage: Stage): Promise<Result> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  if (!stageSchema.safeParse(stage).success || stage === 'received') return fail('INVALID_INPUT')
  const { data: before } = await supabase.from('applications').select('user_id, stage').eq('id', id)
  const { data, error } = await supabase.from('applications').update({ stage }).eq('id', id).select('id')
  if (error) return fail('INVALID_INPUT')
  if (data.length === 0) return fail('NOT_FOUND')
  revalidateAdmin()
  await pushStageChange(before ?? [], stage)
  return { ok: true }
}
