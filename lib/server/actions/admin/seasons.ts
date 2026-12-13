'use server'
import {
  fail,
  type CareWeekInput,
  type GuideWeekInput,
  type LetterGreetingsInput,
  type Result,
  type SeasonInput,
} from '@/types/contracts'
import { byWeek, seasonsOverlap } from '@/lib/domain/season'
import {
  careWeekSchema,
  guideWeekSchema,
  isUuid,
  letterGreetingsSchema,
  weekSchema,
  seasonInputSchema,
} from '@/lib/domain/schemas'
import { revalidateAdmin, revalidateLetterGreetings, revalidateSeasonWeeks } from '../../revalidate'
import { adminOrNull, type Supabase } from '../../session'

// 모든 운영자 동작은 여기서 is_admin을 확인하고, 쓰기는 운영자 세션 + RLS(운영자 정책)로 한다. 이 폴더는 service role을 쓰지 않는다(배송 푸시는 lib/server/push.ts).

/** A-SS-02: 새 시즌이면 season_weeks 1~8을 만들고 copyFromSeasonId가 있으면 내용 복사(싹싹레터 인사 포함) */
export async function saveSeason(
  input: SeasonInput,
  opts?: { id?: string; copyFromSeasonId?: string },
): Promise<Result<{ id: string }>> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  const parsed = seasonInputSchema.safeParse(input)
  if (!parsed.success) return fail('INVALID_INPUT')
  const s = parsed.data

  const { data: others } = await supabase.from('seasons').select('id, recruit_start, start_date')
  const mine = { recruitStart: s.recruitStart, startDate: s.startDate }
  if ((others ?? []).some((o) => o.id !== opts?.id && seasonsOverlap(mine, { recruitStart: o.recruit_start, startDate: o.start_date })))
    return fail('SEASON_OVERLAP')

  const row = {
    number: s.number,
    start_date: s.startDate,
    species_id: s.speciesId,
    recruit_start: s.recruitStart,
    recruit_end: s.recruitEnd,
    apply_url: s.applyUrl,
    contact: s.contact,
  }
  const saved = opts?.id
    ? await supabase.from('seasons').update(row).eq('id', opts.id).select('id').maybeSingle()
    : await supabase.from('seasons').insert(row).select('id').single()
  if (saved.error?.code === '23P01') return fail('SEASON_OVERLAP') // 동시에 저장한 경우 DB 제약이 막는다
  if (saved.error?.code === '23505') return fail('SEASON_NUMBER_TAKEN')
  if (saved.error) return fail('INVALID_INPUT')
  if (!saved.data) return fail('NOT_FOUND')
  const id = saved.data.id

  if (!opts?.id) {
    const { data: source } = opts?.copyFromSeasonId
      ? await supabase.from('season_weeks').select('*').eq('season_id', opts.copyFromSeasonId)
      : { data: [] }
    const weeks = byWeek(source).map((from, i) => ({
      season_id: id,
      week: i + 1,
      care_text: from?.care_text ?? null,
      write_hint: from?.write_hint ?? null,
      guide_title: from?.guide_title ?? null,
      guide_body: from?.guide_body ?? null,
      guide_todos: from?.guide_todos ?? [],
      greeting: from?.greeting ?? null,
    }))
    const { error } = await supabase.from('season_weeks').insert(weeks)
    if (error) {
      await supabase.from('seasons').delete().eq('id', id) // 주차 없는 시즌을 남기지 않는다
      return fail('INVALID_INPUT')
    }
    // 0주·빈 주차 인사(LETTER-GREET)도 이전 시즌에서 복사한다. 실패해도 기본 문구가 나오므로 시즌 저장은 그대로 둔다
    if (opts?.copyFromSeasonId) {
      const { data: prev } = await supabase
        .from('seasons')
        .select('letter_greeting_env, letter_greeting_empty')
        .eq('id', opts.copyFromSeasonId)
        .maybeSingle()
      if (prev && (prev.letter_greeting_env || prev.letter_greeting_empty))
        await supabase.from('seasons').update(prev).eq('id', id)
    }
  }
  revalidateAdmin()
  return { ok: true, id }
}

// ── A-CT-01·02·04 (M4) ──

/** 시즌·주차 한 행에 쓰기(없으면 만든다, 넘긴 열만 바뀜). 없는 시즌은 NOT_FOUND */
async function upsertWeek(
  supabase: Supabase,
  seasonId: string,
  week: number,
  cols:
    | { care_text: string | null; write_hint: string | null }
    | { guide_title: string | null; guide_body: string | null; guide_todos: string[]; greeting?: string | null },
): Promise<Result> {
  if (!isUuid(seasonId)) return fail('NOT_FOUND')
  if (!weekSchema.safeParse(week).success) return fail('INVALID_INPUT')
  const { error } = await supabase
    .from('season_weeks')
    .upsert({ season_id: seasonId, week, ...cols, updated_at: new Date().toISOString() })
  if (error) return fail(error.code === '23503' ? 'NOT_FOUND' : 'INVALID_INPUT')
  revalidateSeasonWeeks()
  return { ok: true }
}

/** A-CT-01 이번 주 돌봄: 배너 문구(30자) + 글쓰기 안내(40자, 선택). 비우면 null(배너 문구가 없으면 그 주 배너를 숨김) */
export async function saveCareWeek(seasonId: string, week: number, input: CareWeekInput): Promise<Result> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  const parsed = careWeekSchema.safeParse(input)
  if (!parsed.success) return fail('INVALID_INPUT')
  return upsertWeek(supabase, seasonId, week, { care_text: parsed.data.careText, write_hint: parsed.data.writeHint })
}

/**
 * A-CT-02 주차별 팁: 제목(30자)·내용(500자)·이번 주 할 일(최대 3줄, 줄마다 30자, 빈 줄은 뺌)
 * + 그 주차 씨앗 박사 인사(greeting, LETTER_GREETING_MAX자 한 줄, 비우면 null = 기본 문구). greeting을 빼면 저장된 인사는 그대로
 */
export async function saveGuideWeek(seasonId: string, week: number, input: GuideWeekInput): Promise<Result> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  const parsed = guideWeekSchema.safeParse(input)
  if (!parsed.success) return fail('INVALID_INPUT')
  return upsertWeek(supabase, seasonId, week, {
    guide_title: parsed.data.title,
    guide_body: parsed.data.body,
    guide_todos: parsed.data.todos,
    ...(parsed.data.greeting !== undefined && { greeting: parsed.data.greeting }),
  })
}

/** A-CT-02 싹싹레터 0주(env)·빈 주차(empty) 씨앗 박사 인사(시즌 행). 비우면 null = 기본 문구. 없는 시즌은 NOT_FOUND */
export async function saveLetterGreetings(seasonId: string, input: LetterGreetingsInput): Promise<Result> {
  const supabase = await adminOrNull()
  if (!supabase) return fail('FORBIDDEN')
  if (!isUuid(seasonId)) return fail('NOT_FOUND')
  const parsed = letterGreetingsSchema.safeParse(input)
  if (!parsed.success) return fail('INVALID_INPUT')
  const { data, error } = await supabase
    .from('seasons')
    .update({ letter_greeting_env: parsed.data.env, letter_greeting_empty: parsed.data.empty })
    .eq('id', seasonId)
    .select('id')
  if (error) return fail('INVALID_INPUT')
  if (!data.length) return fail('NOT_FOUND')
  revalidateLetterGreetings()
  return { ok: true }
}
