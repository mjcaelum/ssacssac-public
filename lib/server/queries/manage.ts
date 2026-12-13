import 'server-only'
import { notFound } from 'next/navigation'
import type { Location, ManageList, PlantDetail, PlantFormInit, PlantPostPhoto } from '@/types/contracts'
import { MAX_PLANTS, PLANT_DETAIL_POSTS } from '@/lib/domain/constants'
import { todaySeoul, toSeoulDate } from '@/lib/domain/dates'
import { plantSeedTag, postSeedTag, sortForManage } from '@/lib/domain/plants'
import { isUuid } from '@/lib/domain/schemas'
import { daysGrown } from '@/lib/domain/watering'
import { tempAlert } from '@/lib/domain/weather'
import { careDueOn } from '@/lib/domain/care'
import { loadWatering, myPlantCards, plantCount, plantImageUrl, seasonRef, speciesOption } from '../plants'
import { thumbOf } from '../posts'
import { currentSeasonRow, imageUrl, myCurrentApplication, requireUser } from '../session'

/** M-MG-01 관리 홈 */
export async function getManageList(): Promise<ManageList> {
  const { supabase, uid } = await requireUser()
  const cards = await myPlantCards(supabase, uid)
  const rowById = new Map(cards.map((c) => [c.card.id, c]))
  const today = todaySeoul()
  const plants = sortForManage(cards).map((c) => {
    const row = rowById.get(c.id)!
    return {
      ...c,
      intervalDays: row.intervalDays,
      lastWateredOn: row.lastWateredOn,
      createdAt: row.createdAt,
      careDueOn: careDueOn(c, row.previousWateredOn, row.intervalDays, today),
    }
  })
  return { plants, canAdd: plants.length < MAX_PLANTS }
}

/** M-MG-02 식물 상세. 내 식물이 아니면 notFound */
export async function getPlantDetail(id: string): Promise<PlantDetail> {
  const { supabase, uid } = await requireUser()
  const { data: p } = await supabase
    .from('plants')
    .select('*, plant_species(*), seasons(id, number, start_date, recruit_start)')
    .eq('id', id)
    .maybeSingle()
  if (!p) notFound()

  const today = todaySeoul()
  const location = p.location as Location
  const [watering, current, { data: me }, { data: posts }, { count: postCount }] = await Promise.all([
    loadWatering(supabase, id, p),
    currentSeasonRow(supabase),
    supabase.from('profiles').select('nickname, avatar_path, region_code').eq('id', uid).single(),
    supabase
      .from('posts')
      .select('id, photo_paths, plant_name, cheer_count, comment_count, is_private, body, created_at, seasons(id, number, start_date, recruit_start)')
      .eq('plant_id', id)
      .eq('user_id', uid)
      .order('created_at', { ascending: false })
      .limit(PLANT_DETAIL_POSTS),
    supabase.from('posts').select('id', { count: 'exact', head: true }).eq('plant_id', id).eq('user_id', uid),
  ])
  if (!watering) notFound()

  const currentId = current?.id ?? null
  const seedTag = plantSeedTag(seasonRef(p.seasons), currentId, today)

  const outside = location !== 'indoor'
  // 기온 안내: 오늘(서울) 날씨 행이 없으면(수집 전) null
  const weather =
    outside && me?.region_code
      ? await supabase.from('weather_daily').select('tmin, tmax').eq('region_code', me.region_code).eq('date', today).maybeSingle()
      : null
  const alert: PlantDetail['tempAlert'] = weather ? tempAlert(location, p.plant_species, weather.data) : null

  const author = { id: uid, nickname: me?.nickname ?? '', avatarUrl: imageUrl(supabase, me?.avatar_path ?? null) }
  return {
    plant: {
      id: p.id,
      nickname: p.nickname,
      imageUrl: plantImageUrl(supabase, p),
      hasCustomPhoto: p.photo_path !== null,
      speciesName: p.plant_species?.name ?? p.custom_species ?? '',
      location,
      daysGrown: daysGrown(p.started_on, today),
      seedTag,
    },
    watering,
    tempAlert: alert,
    // 기온 기준값이 하나도 없는 종류(직접 입력 포함)는 동네를 골라도 안내할 수 없으니 묻지 않는다(QA M2 F7)
    needsRegion:
      outside &&
      !me?.region_code &&
      [p.plant_species?.temp_min, p.plant_species?.temp_max, p.plant_species?.winter_min].some((t) => t != null),
    posts: (posts ?? []).map((post) => {
      const date = toSeoulDate(post.created_at)
      return { ...thumbOf(supabase, post, author, postSeedTag(seasonRef(post.seasons), date, currentId, today)), date }
    }),
    postCount: postCount ?? 0,
    hasPostPhotos: (posts ?? []).length > 0, // 게시물은 사진이 1장 이상(05 Q9)
  }
}

/** M-MG-02 기록 사진에서 고르기: 이 식물로 올린 내 게시물 사진, 최신 글 먼저 */
export async function getPlantPostPhotos(id: string): Promise<PlantPostPhoto[]> {
  const { supabase, uid } = await requireUser()
  const [{ data: plant }, { data: posts }] = await Promise.all([
    supabase.from('plants').select('id').eq('id', id).maybeSingle(),
    supabase
      .from('posts')
      .select('photo_paths, created_at')
      .eq('plant_id', id)
      .eq('user_id', uid)
      .order('created_at', { ascending: false }),
  ])
  if (!plant) notFound()
  return (posts ?? []).flatMap((post) =>
    post.photo_paths.map((path) => ({ path, url: imageUrl(supabase, path)!, date: toSeoulDate(post.created_at) })),
  )
}

/** M-MG-03 식물 추가(id 없음)·수정. groupId = /plants/new?group= (소모임 가입 중, 읽을 수 없는 모임이면 joining null) */
export async function getPlantForm(id?: string, groupId?: string): Promise<PlantFormInit> {
  const { supabase, uid } = await requireUser()
  const [mine, count, plantRes, groupRes] = await Promise.all([
    myCurrentApplication(supabase, uid),
    plantCount(supabase, uid),
    id ? supabase.from('plants').select('*, plant_species(*)').eq('id', id).maybeSingle() : null,
    !id && groupId && isUuid(groupId)
      ? supabase.from('groups').select('id, name, species_id, plant_species(name)').eq('id', groupId).maybeSingle()
      : null,
  ])
  const g = groupRes?.data ?? null
  const p = plantRes?.data ?? null
  if (id && !p) notFound()
  return {
    plant: p
      ? {
          id: p.id,
          nickname: p.nickname,
          speciesId: p.species_id,
          customSpecies: p.species_id ? null : p.custom_species,
          location: p.location as Location,
          waterIntervalDays: p.water_interval_days,
          photoPath: p.photo_path,
          startedOn: p.started_on,
          isSeedForest: p.seed_season_id !== null,
          imageUrl: plantImageUrl(supabase, p),
        }
      : null,
    species: p?.plant_species ? speciesOption(supabase, p.plant_species) : null,
    showSeedToggle: mine !== null,
    seasonNumber: mine?.season.number ?? null,
    canAdd: count < MAX_PLANTS,
    joining: g ? { groupId: g.id, groupName: g.name, speciesId: g.species_id, speciesName: g.plant_species?.name ?? '' } : null,
  }
}
