'use server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import {
  fail,
  type ErrorCode,
  type PlantCard,
  type PlantInput,
  type PlantPhotoSource,
  type Result,
  type SpeciesOption,
  type PlantPosts,
  type MissionId,
  type Watering,
} from '@/types/contracts'
import { MAX_PLANTS, PLANT_POSTS_PAGE, SPECIES_QUERY_MAX, SPECIES_SEARCH_LIMIT } from '@/lib/domain/constants'
import { todaySeoul, toSeoulDate } from '@/lib/domain/dates'
import { raisedCode } from '@/lib/domain/errors'
import { containsPattern, decodeCursor, latestAfterFilter, toPage } from '@/lib/domain/feed'
import { seedToggleError } from '@/lib/domain/plants'
import { dateSchema, isUuid, plantInputSchema } from '@/lib/domain/schemas'
import { isOwnPath } from '@/lib/domain/storage-paths'
import { snoozeTarget } from '@/lib/domain/watering'
import { loadWatering, myPlantCards, plantCount, plantImageUrl, speciesOption } from '../plants'
import { POST_THUMB_COLS, toThumbs } from '../posts'
import { revalidatePlant } from '../revalidate'
import { myCurrentApplication, userSession } from '../session'
import { removeOwnFiles } from '../storage'
import { trackMission } from '../mission'

// 모든 동작은 사용자 세션 + RLS(plants_own, watering_logs_*)로 쓴다. 남의 식물은 RLS가 0행/거부로 막고 NOT_FOUND로 돌려준다.


/** plants 쓰기 오류 → 오류 코드: 트리거 plants_guard 예외, 같은 별명(23505), 그 밖(없는 종류 23503 등)은 INVALID_INPUT */
function saveError(error: { code: string; message: string }): ErrorCode {
  const raised = raisedCode(error, ['PLANT_LIMIT', 'NOT_SEED_APPLICANT', 'SEED_LOCKED'])
  if (raised) return raised
  return error.code === '23505' ? 'PLANT_NAME_TAKEN' : 'INVALID_INPUT'
}

/** M-MG-04 종류 검색 시트(입력할 때마다 부른다). q가 비면 가나다순 처음 100개 */
export async function searchSpecies(q: string): Promise<SpeciesOption[]> {
  const s = await userSession()
  if (!s) return []
  let query = s.supabase
    .from('plant_species')
    .select('id, name, image_path, water_interval_days, temp_min, temp_max')
    .order('name')
    .limit(SPECIES_SEARCH_LIMIT)
  const term = String(q ?? '').trim().slice(0, SPECIES_QUERY_MAX)
  if (term) query = query.ilike('name', containsPattern(term))
  const { data } = await query
  return (data ?? []).map((row) => speciesOption(s.supabase, row))
}

/** M-MG-04 식물 추가. started_on = 오늘, 씨앗 토글은 진행 중 시즌 신청자만 */
export async function createPlant(input: PlantInput): Promise<Result<{ id: string; missionDone?: MissionId }>> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  const parsed = plantInputSchema.safeParse(input)
  if (!parsed.success) return fail('INVALID_INPUT')
  const v = parsed.data
  if (v.photoPath && !isOwnPath(v.photoPath, s.uid, 'plants')) return fail('INVALID_INPUT')

  if ((await plantCount(s.supabase, s.uid)) >= MAX_PLANTS) return fail('PLANT_LIMIT')
  let seedSeasonId: string | null = null
  if (v.isSeedForest) {
    const mine = await myCurrentApplication(s.supabase, s.uid)
    if (!mine) return fail('NOT_SEED_APPLICANT')
    seedSeasonId = mine.season.id
  }

  const missionDone = await trackMission(s.supabase, s.uid, 'registerPlant')
  const { data, error } = await s.supabase
    .from('plants')
    .insert({
      user_id: s.uid,
      nickname: v.nickname,
      species_id: v.speciesId,
      custom_species: v.customSpecies,
      location: v.location,
      // 씨앗의 숲 씨앗(목록 종류)은 권장 간격을 따른다
      water_interval_days: seedSeasonId && v.speciesId ? null : v.waterIntervalDays,
      photo_path: v.photoPath,
      started_on: todaySeoul(),
      seed_season_id: seedSeasonId,
    })
    .select('id')
    .single()
  if (error) return fail(saveError(error))
  revalidatePlant()
  return { ok: true, id: data.id, missionDone: await missionDone() }
}

/** M-MG-04 식물 수정. 이미 씨앗인 식물은 그 시즌을 유지하고 끌 수 없다(SEED_LOCKED), 새로 켤 때만 진행 중 시즌 신청자인지 본다 */
export async function updatePlant(id: string, input: PlantInput): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  const parsed = plantInputSchema.safeParse(input)
  if (!parsed.success || !isUuid(id)) return fail('INVALID_INPUT')
  const v = parsed.data
  if (v.startedOn && v.startedOn > todaySeoul()) return fail('INVALID_INPUT')

  const { data: old } = await s.supabase.from('plants').select('seed_season_id, photo_path').eq('id', id).maybeSingle()
  if (!old) return fail('NOT_FOUND')
  if (v.photoPath && v.photoPath !== old.photo_path && !isOwnPath(v.photoPath, s.uid, 'plants')) return fail('INVALID_INPUT')

  const locked = seedToggleError(old.seed_season_id, v.isSeedForest)
  if (locked) return fail(locked)
  let seedSeasonId: string | null = null
  if (v.isSeedForest) {
    seedSeasonId = old.seed_season_id
    if (!seedSeasonId) {
      const mine = await myCurrentApplication(s.supabase, s.uid)
      if (!mine) return fail('NOT_SEED_APPLICANT')
      seedSeasonId = mine.season.id
    }
  }

  const { error } = await s.supabase
    .from('plants')
    .update({
      nickname: v.nickname,
      species_id: v.speciesId,
      custom_species: v.customSpecies,
      location: v.location,
      water_interval_days: seedSeasonId && v.speciesId ? null : v.waterIntervalDays,
      photo_path: v.photoPath,
      ...(v.startedOn ? { started_on: v.startedOn } : {}),
      seed_season_id: seedSeasonId,
    })
    .eq('id', id)
  if (error) return fail(saveError(error))
  if (old.photo_path !== v.photoPath) await removeOwnFiles(s.uid, 'plants', [old.photo_path])
  revalidatePlant(id)
  return { ok: true }
}

/** M-MG-04 식물 삭제. 물 기록은 cascade, 게시물은 plant_id만 null(plant_name 스냅숏 유지) */
export async function deletePlant(id: string): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(id)) return fail('NOT_FOUND')
  const { data } = await s.supabase.from('plants').delete().eq('id', id).select('photo_path').maybeSingle()
  if (!data) return fail('NOT_FOUND')
  await removeOwnFiles(s.uid, 'plants', [data.photo_path])
  revalidatePlant()
  revalidatePath('/my')
  return { ok: true }
}

/** M-MG-02 대표 사진: 앨범(올린 경로) / 이 식물의 기록 사진 / 기본 그림 */
export async function setPlantPhoto(id: string, src: PlantPhotoSource): Promise<Result<{ imageUrl: string | null }>> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(id)) return fail('NOT_FOUND')
  const { data: old } = await s.supabase.from('plants').select('photo_path').eq('id', id).maybeSingle()
  if (!old) return fail('NOT_FOUND')

  let path: string | null = null
  if (src?.kind === 'upload') {
    if (!isOwnPath(src.path, s.uid, 'plants')) return fail('INVALID_INPUT')
    path = src.path
  } else if (src?.kind === 'post') {
    const { count } = await s.supabase
      .from('posts')
      .select('id', { count: 'exact', head: true })
      .eq('plant_id', id)
      .eq('user_id', s.uid)
      .contains('photo_paths', [src.path])
    if (!count) return fail('INVALID_INPUT')
    path = src.path
  } else if (src?.kind !== 'default') return fail('INVALID_INPUT')

  const { data, error } = await s.supabase
    .from('plants')
    .update({ photo_path: path })
    .eq('id', id)
    .select('photo_path, plant_species(image_path)')
    .single()
  if (error) return fail('NOT_FOUND')
  if (old.photo_path !== path) await removeOwnFiles(s.uid, 'plants', [old.photo_path])
  revalidatePlant(id)
  return { ok: true, imageUrl: plantImageUrl(s.supabase, data) }
}

/** M-HM-02·M-MG-01·02 물 줬어요: 오늘(서울)로 기록. 같은 날 두 번은 unique (plant_id, watered_on)이 막는다 */
export async function waterPlant(plantId: string): Promise<Result<{ card: PlantCard; missionDone?: MissionId }>> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(plantId)) return fail('NOT_FOUND')
  const missionDone = await trackMission(s.supabase, s.uid, 'water')
  const { error } = await s.supabase.from('watering_logs').insert({ plant_id: plantId, watered_on: todaySeoul() })
  if (error?.code === '23505') return fail('ALREADY_WATERED_TODAY')
  if (error) return fail('NOT_FOUND') // RLS(42501): 남의 식물·없는 식물
  const [row] = await myPlantCards(s.supabase, s.uid, [plantId])
  revalidatePlant(plantId)
  return { ok: true, card: row.card, missionDone: await missionDone() }
}

/** M-MG-02 아직 축축해요: 물 줄 날이 오늘이거나 지났을 때만, max(next, today) + 1로 미룬다 */
export async function snoozeWatering(id: string): Promise<Result<{ nextWateringDate: string }>> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(id)) return fail('NOT_FOUND')
  const watering = await loadWatering(s.supabase, id)
  if (!watering) return fail('NOT_FOUND')
  if (!watering.isDue) return fail('NOT_DUE')
  const next = snoozeTarget(watering.nextWateringDate, todaySeoul())
  const { error } = await s.supabase.from('plants').update({ snoozed_to: next }).eq('id', id)
  if (error) return fail('NOT_FOUND')
  revalidatePlant(id)
  return { ok: true, nextWateringDate: next }
}

/**
 * M-MG-02 "물 주기 수정" 달력 시트 저장: add 날짜 넣기(이미 있으면 무시) + remove 날짜 지우기를 한 트랜잭션(RPC save_watering_days).
 * 오늘 이후 날짜는 WATERING_DATE_FUTURE. 미룬 날은 트리거가 비운다
 */
export async function saveWateringDays(
  id: string,
  change: { add: string[]; remove: string[] },
): Promise<Result<{ watering: Watering; missionDone?: MissionId }>> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(id)) return fail('NOT_FOUND')
  const days = z.array(dateSchema).max(400)
  const add = days.safeParse(change?.add ?? [])
  const remove = days.safeParse(change?.remove ?? [])
  if (!add.success || !remove.success) return fail('INVALID_INPUT')
  if (add.data.some((d) => d > todaySeoul())) return fail('WATERING_DATE_FUTURE')
  const missionDone = await trackMission(s.supabase, s.uid, 'water')
  const { error } = await s.supabase.rpc('save_watering_days', { pid: id, p_add: add.data, p_remove: remove.data })
  const raised = raisedCode(error, ['NOT_FOUND', 'WATERING_DATE_FUTURE'])
  if (raised) return fail(raised)
  if (error?.code === '42501') return fail('NOT_FOUND') // RLS: 남의 식물
  if (error) throw new Error(`saveWateringDays: ${error.message}`)
  revalidatePlant(id)
  return { ok: true, watering: (await loadWatering(s.supabase, id))!, missionDone: await missionDone() }
}

/** M-MG-04 이 식물의 기록 전체: 내 기록(공개·나만 보기·숨긴 기록) 최신순 30개씩. 내 식물이 아니면 빈 쪽 */
export async function getPlantPosts(id: string, cursor?: string): Promise<PlantPosts> {
  const s = await userSession()
  const empty: PlantPosts = { plantName: '', posts: { items: [], nextCursor: null } }
  if (!s || !isUuid(id)) return empty
  const after = cursor ? decodeCursor(cursor) : null
  if (cursor && !after) return empty
  const { data: plant } = await s.supabase.from('plants').select('nickname').eq('id', id).maybeSingle()
  if (!plant) return empty
  let query = s.supabase
    .from('posts')
    .select(POST_THUMB_COLS)
    .eq('plant_id', id)
    .eq('user_id', s.uid)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(PLANT_POSTS_PAGE + 1)
  if (after) query = query.or(latestAfterFilter(after))
  const { data, error } = await query
  if (error) throw new Error(`getPlantPosts: ${error.message}`)
  const { rows, nextCursor } = toPage(data, PLANT_POSTS_PAGE, false)
  const thumbs = await toThumbs(s.supabase, rows)
  return {
    plantName: plant.nickname,
    posts: { items: thumbs.map((t, i) => ({ ...t, date: toSeoulDate(rows[i].created_at) })), nextCursor },
  }
}
