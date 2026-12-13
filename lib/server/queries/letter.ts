import 'server-only'
// M-HM-05 싹싹레터 읽기(예전 queries/manage에 있던 getLetter)
import type { LetterData } from '@/types/contracts'
import { todaySeoul } from '@/lib/domain/dates'
import { fillLetterGreetings, letterChecks } from '@/lib/domain/letter'
import { byWeek, seasonPhase, seasonWeek } from '@/lib/domain/season'
import { hasSeedPlant, speciesEnvironment } from '../plants'
import { currentSeasonRow, requireUser } from '../session'

/** M-HM-05 싹싹레터(예전 getGuide). 진행 중 시즌이 없거나 내 식물 중 그 시즌 씨앗이 없으면 null */
export async function getLetter(): Promise<LetterData | null> {
  const { supabase, uid } = await requireUser()
  const season = await currentSeasonRow(supabase)
  if (!season) return null
  const [seedPlant, { data: species }, { data: rows }, { data: checkRows }] = await Promise.all([
    hasSeedPlant(supabase, uid, season.id),
    supabase.from('plant_species').select('*').eq('id', season.species_id).single(),
    supabase.from('season_weeks').select('*').eq('season_id', season.id),
    // 내 숙제 체크(LETTER-CHECK). RLS가 본인 행만 돌려준다
    supabase.from('letter_checks').select('week, item_index').eq('user_id', uid).eq('season_id', season.id),
  ])
  if (!seedPlant || !species) return null
  const today = todaySeoul()
  const active = seasonPhase({ recruitStart: season.recruit_start, startDate: season.start_date }, today) === 'active'
  const weeks = byWeek(rows)
  return {
    checks: letterChecks(checkRows ?? [], weeks.map((w) => (w?.guide_todos ?? []).length)),
    seasonNumber: season.number,
    currentWeek: active ? seasonWeek(season.start_date, today) : 0,
    environment: speciesEnvironment(supabase, species),
    weeks: weeks.map((w, i) => ({ week: i + 1, title: w?.guide_title ?? '', body: w?.guide_body ?? '', todos: w?.guide_todos ?? [] })),
    // 씨앗 박사 인사: 시즌별 운영자 문구, 비었으면 기본 문구(LETTER-GREET)
    greetings: fillLetterGreetings({
      env: season.letter_greeting_env,
      weeks: weeks.map((w) => w?.greeting),
      empty: season.letter_greeting_empty,
    }),
  }
}
