'use server'
// 운영자 커뮤니티 동작: A-FD-01 게시물·댓글 삭제·숨기기, A-GR-01 소모임 숨기기·삭제, A-EV-01 환경활동, A-EV-02 참여 확인(02-contracts 8장).
// 모두 adminOrNull로 운영자를 확인하고 운영자 세션 + RLS로 쓴다. 전화번호 매칭·CSV 확인 넣기만 service role(profiles.phone 열 권한 없음).
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { fail, type ActivityInput, type ParticipantCsvResult, type Result } from '@/types/contracts'
import { createAdminClient } from '@/lib/supabase/admin'
import { chunk } from '@/lib/domain/collections'
import { csvCell, parsePhoneCsv, unmatchedPhoneRows } from '@/lib/domain/csv'
import { formatPhone } from '@/lib/domain/phone'
import { activityInputSchema, isUuid, uuidSchema } from '@/lib/domain/schemas'
import {
  revalidateAdminActivities,
  revalidateAdminFeed,
  revalidateAdminGroups,
  revalidateParticipants,
} from '../revalidate'
import { adminOrNull } from '../session'
import { removeFiles } from '../storage'


/** A-FD-01 숨기기 / 숨김 풀기. 숨긴 기록은 피드·검색·홈·다른 사람 피드에서 빠진다. 작성자에게 알리지 않는다 */
export async function adminSetPostHidden(id: string, hidden: boolean): Promise<Result> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  if (!isUuid(id)) return fail('NOT_FOUND')
  const { data, error } = await supabase.rpc('admin_set_post_hidden', { pid: id, hidden: hidden === true })
  if (error) throw new Error(`admin_set_post_hidden: ${error.message}`)
  if (!data) return fail('NOT_FOUND')
  revalidateAdminFeed()
  return { ok: true }
}

/**
 * A-FD-01 게시물 삭제(확인 팝업 뒤). 응원·댓글·알림은 FK cascade로 함께 지워진다.
 * Storage 사진은 남긴다: 01-erd에 운영자 삭제 때 파일 규칙이 없고, users/ 경로는 본인만 지울 수 있다(Storage 정책).
 */
export async function adminDeletePost(id: string): Promise<Result> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  if (!isUuid(id)) return fail('NOT_FOUND')
  const { data, error } = await supabase.from('posts').delete().eq('id', id).select('id')
  if (error || !data.length) return fail('NOT_FOUND')
  revalidateAdminFeed()
  return { ok: true }
}

/** A-FD-01 댓글 삭제. 댓글 알림은 FK cascade로 지워진다 */
export async function adminDeleteComment(id: string): Promise<Result> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  if (!isUuid(id)) return fail('NOT_FOUND')
  const { data, error } = await supabase.from('comments').delete().eq('id', id).select('post_id')
  if (error || !data.length) return fail('NOT_FOUND')
  revalidatePath('/admin/feed')
  revalidatePath(`/posts/${data[0].post_id}`)
  return { ok: true }
}

/** A-GR-01 숨기기 / 숨김 풀기. 숨긴 모임은 멤버·운영자 말고는 목록·화면에서 안 보인다. 숨기면 그 모임 신고를 처리됨으로 */
export async function adminSetGroupHidden(id: string, hidden: boolean): Promise<Result> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  if (!isUuid(id)) return fail('NOT_FOUND')
  const now = new Date().toISOString()
  const { data, error } = await supabase
    .from('groups')
    .update({ hidden_at: hidden ? now : null })
    .eq('id', id)
    .select('id')
  if (error) throw new Error(`adminSetGroupHidden: ${error.message}`)
  if (!data.length) return fail('NOT_FOUND')
  if (hidden) await supabase.from('reports').update({ resolved_at: now }).eq('group_id', id).is('resolved_at', null)
  revalidateAdminGroups()
  return { ok: true }
}

/** A-GR-01 삭제(확인 뒤): 글·댓글·멤버·알림·신고가 cascade로 함께 지워지고, 커버·글 사진 파일도 지운다 */
export async function adminDeleteGroup(id: string): Promise<Result> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  if (!isUuid(id)) return fail('NOT_FOUND')
  const { data: posts } = await supabase.from('group_posts').select('photo_paths').eq('group_id', id)
  const { data, error } = await supabase.from('groups').delete().eq('id', id).select('cover_path')
  if (error) throw new Error(`adminDeleteGroup: ${error.message}`)
  if (!data.length) return fail('NOT_FOUND')
  const paths = [data[0].cover_path, ...(posts ?? []).flatMap((p) => p.photo_paths)]
  await removeFiles(paths, 'adminDeleteGroup files') // 파일이 남아도 모임 삭제는 끝났다
  revalidateAdminGroups()
  return { ok: true }
}

/** A-EV-01 등록·수정. 이미지는 createUploadUrl('activity'), 신청 링크는 https만, 정원은 선택(비우면 null) */
export async function saveActivity(input: ActivityInput): Promise<Result<{ id: string }>> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  const parsed = activityInputSchema.safeParse(input)
  if (!parsed.success) return fail('INVALID_INPUT')
  const a = parsed.data
  const row = {
    title: a.title,
    intro: a.intro,
    image_path: a.imagePath,
    starts_on: a.startsOn,
    time_label: a.timeLabel,
    place: a.place,
    apply_url: a.applyUrl,
    recruit_start: a.recruitStart,
    recruit_end: a.recruitEnd,
    capacity: a.capacity ?? null,
    visible: a.visible,
  }
  const saved = a.id
    ? await supabase.from('eco_activities').update(row).eq('id', a.id).select('id').maybeSingle()
    : await supabase.from('eco_activities').insert(row).select('id').single()
  if (saved.error?.code === '23514') return fail('INVALID_INPUT')
  if (saved.error) throw new Error(`saveActivity: ${saved.error.message}`)
  if (!saved.data) return fail('NOT_FOUND')
  revalidateAdminActivities()
  return { ok: true, id: saved.data.id }
}

/** A-EV-01 삭제: 참여 기록은 cascade, 이 활동을 고른 모임은 activity_id null(화면에서 카드가 사라짐) */
export async function deleteActivity(id: string): Promise<Result> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  if (!isUuid(id)) return fail('NOT_FOUND')
  const { data, error } = await supabase.from('eco_activities').delete().eq('id', id).select('image_path')
  if (error) throw new Error(`deleteActivity: ${error.message}`)
  if (!data.length) return fail('NOT_FOUND')
  revalidateAdminActivities()
  return { ok: true }
}

/** A-EV-02 개별·현장 확인: "신청했어요" 행이 있는 사람만. 이미 확인된 사람은 그대로 */
export async function confirmParticipants(activityId: string, userIds: string[], method: 'manual' | 'onsite'): Promise<Result<{ updated: number }>> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  const ids = z.array(uuidSchema).min(1).max(500).safeParse(userIds)
  if (!isUuid(activityId) || !ids.success || (method !== 'manual' && method !== 'onsite')) return fail('INVALID_INPUT')
  const { data, error } = await supabase
    .from('eco_participations')
    .update({ confirmed_at: new Date().toISOString(), confirm_method: method })
    .eq('activity_id', activityId)
    .in('user_id', ids.data)
    .is('confirmed_at', null)
    .select('user_id')
  if (error) throw new Error(`confirmParticipants: ${error.message}`)
  revalidateParticipants(activityId)
  return { ok: true, updated: data.length }
}

/**
 * A-EV-02 확인 취소: "신청했어요" 행이면 confirmed_at을 비운다(MY는 다시 "검토중").
 * CSV로만 생긴 행(applied_at 없음)은 지운다 — 신청한 적 없는 사람이 "검토중"·신청 수에 남지 않게(QA V6 admin F3)
 */
export async function unconfirmParticipant(activityId: string, userId: string): Promise<Result> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  if (!isUuid(activityId) || !isUuid(userId)) return fail('NOT_FOUND')
  const { data: row } = await supabase
    .from('eco_participations')
    .select('applied_at')
    .eq('activity_id', activityId)
    .eq('user_id', userId)
    .maybeSingle()
  if (!row) return fail('NOT_FOUND')
  const { error } =
    row.applied_at === null
      ? await supabase.from('eco_participations').delete().eq('activity_id', activityId).eq('user_id', userId).is('applied_at', null)
      : await supabase
          .from('eco_participations')
          .update({ confirmed_at: null, confirm_method: null })
          .eq('activity_id', activityId)
          .eq('user_id', userId)
  if (error) throw new Error(`unconfirmParticipant: ${error.message}`)
  revalidateParticipants(activityId)
  return { ok: true }
}

/**
 * A-EV-02 CSV 양식: 헤더 "닉네임,전화번호" + 지금 "신청했어요" 명단(번호를 넣은 사람만 번호가 채워짐).
 * 화면이 이 글자를 파일로 내려받게 한다(엑셀용 BOM은 화면이 붙인다)
 */
export async function downloadParticipantsCsv(activityId: string): Promise<Result<{ filename: string; csv: string }>> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  if (!isUuid(activityId)) return fail('NOT_FOUND')
  const { data: activity } = await supabase.from('eco_activities').select('title').eq('id', activityId).maybeSingle()
  if (!activity) return fail('NOT_FOUND')
  const { data: parts } = await supabase.from('eco_participations').select('user_id').eq('activity_id', activityId).order('created_at')
  const ids = (parts ?? []).map((p) => p.user_id)
  const { data: people } = ids.length
    ? await createAdminClient().from('profiles').select('id, nickname, phone').in('id', ids)
    : { data: [] }
  const byId = new Map((people ?? []).map((p) => [p.id, p]))
  const lines = ids.map((id) => {
    const p = byId.get(id)
    return `${csvCell(p?.nickname ?? '')},${p?.phone ? formatPhone(p.phone) : ''}`
  })
  return { ok: true, filename: `${activity.title}_참여확인.csv`, csv: ['닉네임,전화번호', ...lines].join('\r\n') }
}

/**
 * A-EV-02 CSV 업로드: "전화번호" 열로 회원(profiles.phone, M-LG-04에서 넣은 사람)과 맞춰 참여 확인(method csv).
 * "신청했어요"를 누르지 않은 회원도 확인 행을 새로 만든다(신청 폼·현장 명단이 기준). 못 이은 줄은 unmatched(줄 번호·번호).
 * 같은 번호를 넣은 계정이 여럿이면 모두 확인한다. 헤더가 없거나 깨진 파일은 CSV_INVALID(아무것도 안 바꿈)
 */
export async function uploadParticipantsCsv(activityId: string, csvText: string): Promise<Result<ParticipantCsvResult>> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  if (!isUuid(activityId)) return fail('NOT_FOUND')
  const rows = parsePhoneCsv(String(csvText ?? ''))
  if (!rows) return fail('CSV_INVALID')
  const { data: activity } = await supabase.from('eco_activities').select('id').eq('id', activityId).maybeSingle()
  if (!activity) return fail('NOT_FOUND')

  const admin = createAdminClient()
  const phones = [...new Set(rows.filter((r) => r.valid).map((r) => r.phone))]
  const owners = new Map<string, string[]>()
  for (const part of chunk(phones, 200)) {
    const { data, error } = await admin.from('profiles').select('id, phone').in('phone', part)
    if (error) throw new Error(`uploadParticipantsCsv: ${error.message}`)
    for (const p of data) if (p.phone) owners.set(p.phone, [...(owners.get(p.phone) ?? []), p.id])
  }
  const userIds = [...new Set([...owners.values()].flat())]
  if (userIds.length) {
    const now = new Date().toISOString()
    const { data: existing } = await admin
      .from('eco_participations')
      .select('user_id, confirmed_at')
      .eq('activity_id', activityId)
      .in('user_id', userIds)
    const have = new Map((existing ?? []).map((e) => [e.user_id, e.confirmed_at]))
    const fresh = userIds.filter((u) => !have.has(u))
    const pending = userIds.filter((u) => have.has(u) && have.get(u) === null)
    if (fresh.length) {
      const { error } = await admin
        .from('eco_participations')
        // applied_at null = 자기 신고 없이 CSV로만 확인된 행(확인 취소하면 지운다)
        .insert(fresh.map((u) => ({ activity_id: activityId, user_id: u, applied_at: null, confirmed_at: now, confirm_method: 'csv' })))
      if (error) throw new Error(`uploadParticipantsCsv insert: ${error.message}`)
    }
    if (pending.length) {
      const { error } = await admin
        .from('eco_participations')
        .update({ confirmed_at: now, confirm_method: 'csv' })
        .eq('activity_id', activityId)
        .in('user_id', pending)
      if (error) throw new Error(`uploadParticipantsCsv update: ${error.message}`)
    }
  }
  revalidateParticipants(activityId)
  // matched = 이번 파일로 이어진 사람 수(같은 번호 계정이 여럿이면 모두). 같은 번호가 다시 나온 줄은 못 이은 줄로(QA V6 admin F2)
  return { ok: true, matched: userIds.length, unmatched: unmatchedPhoneRows(rows, owners) }
}
