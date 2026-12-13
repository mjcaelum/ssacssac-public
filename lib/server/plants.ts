import 'server-only'
import type { PlantCard, SpeciesEnvironment, SpeciesOption } from '@/types/contracts'
import { todaySeoul } from '@/lib/domain/dates'
import { plantCard, wateringSummary, type SeasonRef } from '@/lib/domain/plants'
import { effectiveInterval } from '@/lib/domain/watering'
import { currentSeasonRow, imageUrl, type Supabase } from './session'

type SeasonCols = { id: string; number: number; start_date: string; recruit_start: string } | null

export function seasonRef(s: SeasonCols): SeasonRef | null {
  return s ? { id: s.id, number: s.number, startDate: s.start_date, recruitStart: s.recruit_start } : null
}

/** 식물 대표 그림: 직접 올린 사진, 없으면 종류 기본 그림 */
export function plantImageUrl(
  supabase: Supabase,
  p: { photo_path: string | null; plant_species: { image_path: string | null } | null },
): string | null {
  return imageUrl(supabase, p.photo_path ?? p.plant_species?.image_path ?? null)
}

/** 종류의 "키우는 환경"(싹싹레터 0주, 운영자 주차 콘텐츠 머리) */
export function speciesEnvironment(
  supabase: Supabase,
  sp: {
    name: string
    image_path: string | null
    sunlight: string | null
    soil: string | null
    temp_min: number | null
    temp_max: number | null
    winter_min: number | null
    water_interval_days: number
  },
): SpeciesEnvironment {
  return {
    speciesName: sp.name,
    imageUrl: imageUrl(supabase, sp.image_path),
    sunlight: sp.sunlight,
    soil: sp.soil,
    tempMin: sp.temp_min,
    tempMax: sp.temp_max,
    winterMin: sp.winter_min,
    waterIntervalDays: sp.water_interval_days,
  }
}

/** 이 시즌 씨앗 식물이 있는가. 싹싹레터를 볼 수 있는 사람(getLetter)과 숙제를 체크할 수 있는 사람(setLetterCheck)이 같은 조건이어야 한다 */
export async function hasSeedPlant(supabase: Supabase, uid: string, seasonId: string): Promise<boolean> {
  const { count } = await supabase.from('plants').select('id', { count: 'exact', head: true }).eq('user_id', uid).eq('seed_season_id', seasonId)
  return !!count
}

/** 내 식물 수(MAX_PLANTS 확인용) */
export async function plantCount(supabase: Supabase, uid: string): Promise<number> {
  return (await supabase.from('plants').select('id', { count: 'exact', head: true }).eq('user_id', uid)).count ?? 0
}

/** 내 식물 카드(정렬 전). ids가 있으면 그 식물만. RLS로 본인 식물만 읽힌다 */
export async function myPlantCards(
  supabase: Supabase,
  uid: string,
  ids?: string[],
): Promise<{ card: PlantCard; createdAt: string; lastWateredOn: string | null; previousWateredOn: string | null; intervalDays: number }[]> {
  let query = supabase
    .from('plants')
    .select(
      'id, nickname, photo_path, water_interval_days, snoozed_to, started_on, created_at, plant_species(water_interval_days, image_path), seasons(id, number, start_date, recruit_start), watering_logs(watered_on)',
    )
    .eq('user_id', uid)
    .order('watered_on', { referencedTable: 'watering_logs', ascending: false })
    .limit(2, { referencedTable: 'watering_logs' }) // 최근 2개: [0] 마지막, [1] 그 전(오늘의 돌봄 순서 careDueOn, E3)
  if (ids) query = query.in('id', ids)
  const [{ data, error }, current] = await Promise.all([query, currentSeasonRow(supabase)])
  if (error) throw new Error(`myPlantCards: ${error.message}`)
  const today = todaySeoul()
  return data.map((p) => {
    const lastWateredOn = p.watering_logs[0]?.watered_on ?? null
    return {
      createdAt: p.created_at,
      intervalDays: effectiveInterval(p, p.plant_species),
      lastWateredOn,
      previousWateredOn: p.watering_logs[1]?.watered_on ?? null,
      card: plantCard(
        {
          id: p.id,
          nickname: p.nickname,
          imageUrl: plantImageUrl(supabase, p),
          waterIntervalDays: p.water_interval_days,
          speciesIntervalDays: p.plant_species?.water_interval_days ?? null,
          snoozedTo: p.snoozed_to,
          startedOn: p.started_on,
          lastWateredOn,
          seed: seasonRef(p.seasons),
        },
        current?.id ?? null,
        today,
      ),
    }
  })
}

type WateringPlant = { water_interval_days: number | null; snoozed_to: string | null; plant_species: { water_interval_days: number } | null }

/**
 * 식물 하나의 물 주기 카드(주간 달력·물 준 날 전체). 내 식물이 아니면 null.
 * 이미 읽은 식물 행(간격·미룬 날)을 넘기면 그 행을 다시 읽지 않는다
 */
export async function loadWatering(supabase: Supabase, plantId: string, known?: WateringPlant) {
  const [{ data: plant }, { data: logs }] = await Promise.all([
    known
      ? { data: known }
      : supabase
          .from('plants')
          .select('water_interval_days, snoozed_to, plant_species(water_interval_days)')
          .eq('id', plantId)
          .maybeSingle(),
    supabase.from('watering_logs').select('watered_on').eq('plant_id', plantId).order('watered_on', { ascending: false }),
  ])
  if (!plant) return null
  const interval = effectiveInterval(plant, plant.plant_species)
  return wateringSummary(
    (logs ?? []).map((l) => l.watered_on),
    interval,
    plant.snoozed_to,
    todaySeoul(),
  )
}

/** 식물 종류 → 고르기 항목(식물 추가·수정 화면, 종류 검색) */
export function speciesOption(
  supabase: Supabase,
  s: { id: string; name: string; image_path: string | null; water_interval_days: number; temp_min: number | null; temp_max: number | null },
): SpeciesOption {
  return {
    id: s.id,
    name: s.name,
    imageUrl: imageUrl(supabase, s.image_path),
    waterIntervalDays: s.water_interval_days,
    tempMin: s.temp_min,
    tempMax: s.temp_max,
  }
}
