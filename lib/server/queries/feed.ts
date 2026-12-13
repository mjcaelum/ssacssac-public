import 'server-only'
import { notFound } from 'next/navigation'
import type { ComposeInit, FeedHeader, PostDetail, PostEdit } from '@/types/contracts'
import { COMPOSE_PLACEHOLDER, SEASON_WEEKS } from '@/lib/domain/constants'
import { todaySeoul } from '@/lib/domain/dates'
import { plantSeedTag } from '@/lib/domain/plants'
import { isUuid } from '@/lib/domain/schemas'
import { feedSeasonFilters } from '@/lib/domain/season'
import { daysGrown } from '@/lib/domain/watering'
import { plantImageUrl, seasonRef } from '../plants'
import { chipOf, chipsFor, commentOf, seedTagger } from '../posts'
import { currentSeasonRow, imageUrl, requireUser } from '../session'

/** M-FD-01 필터 머리: 시작한 시즌 전부, 번호 큰 순(mj 요청 2026-12-06). 주차 칩 = currentWeek…1 */
export async function getFeedHeader(): Promise<FeedHeader> {
  const { supabase, uid } = await requireUser()
  const today = todaySeoul()
  const { data, error } = await supabase.from('seasons').select('number, start_date').lte('start_date', today)
  if (error) throw new Error(`getFeedHeader: ${error.message}`)
  return { seasonFilters: feedSeasonFilters(data, today), viewerId: uid }
}

/** M-FD-02 게시물 상세. 없는 글·남의 나만 보기 글은 RLS로 안 읽혀 notFound */
export async function getPost(id: string): Promise<PostDetail> {
  const { supabase, uid } = await requireUser()
  if (!isUuid(id)) notFound()
  const [{ data: post }, { data: comments }, { count: cheered }] = await Promise.all([
    supabase.from('posts').select('*').eq('id', id).maybeSingle(),
    supabase.from('comments').select('id, user_id, body, created_at').eq('post_id', id).order('created_at').order('id'),
    supabase.from('cheers').select('post_id', { count: 'exact', head: true }).eq('post_id', id).eq('user_id', uid),
  ])
  if (!post) notFound()
  const [chips, tag] = await Promise.all([
    chipsFor(supabase, [uid, post.user_id, ...(comments ?? []).map((c) => c.user_id)]),
    seedTagger(supabase),
  ])
  const chip = (userId: string) => chipOf(chips, userId)
  const isMine = post.user_id === uid
  return {
    id: post.id,
    author: chip(post.user_id),
    isMine,
    plantName: post.plant_name,
    plantId: isMine ? post.plant_id : null,
    photoUrls: post.photo_paths.map((p) => imageUrl(supabase, p)!),
    body: post.body,
    seedTag: tag(post.seed_season_id, post.created_at),
    isPrivate: post.is_private,
    cheerCount: post.cheer_count,
    cheeredByMe: (cheered ?? 0) > 0,
    createdAt: post.created_at,
    edited: post.edited_at !== null,
    hidden: post.hidden_at !== null,
    comments: (comments ?? []).map((c) => commentOf(c, chip(c.user_id), uid)),
    viewer: chip(uid),
  }
}

/** M-MY-02 새 기록 준비. careWeek = 이번 주 돌봄 배너에서 열었을 때 그 주차(글쓰기 안내 문구) */
export async function getComposeInit(opts: { plantId?: string; careWeek?: number } = {}): Promise<ComposeInit> {
  const { supabase, uid } = await requireUser()
  const [{ data: plants }, current] = await Promise.all([
    supabase
      .from('plants')
      .select('id, nickname, photo_path, started_on, plant_species(image_path), seasons(id, number, start_date, recruit_start)')
      .eq('user_id', uid)
      .order('created_at'),
    currentSeasonRow(supabase),
  ])
  const today = todaySeoul()
  const myPlants = (plants ?? []).map((p) => ({
    id: p.id,
    nickname: p.nickname,
    imageUrl: plantImageUrl(supabase, p),
    seedTag: plantSeedTag(seasonRef(p.seasons), current?.id ?? null, today),
    daysGrown: daysGrown(p.started_on, today),
  }))

  let bodyPlaceholder = COMPOSE_PLACEHOLDER
  const week = Number(opts.careWeek)
  if (current && Number.isInteger(week) && week >= 1 && week <= SEASON_WEEKS) {
    const { data: w } = await supabase
      .from('season_weeks')
      .select('write_hint')
      .eq('season_id', current.id)
      .eq('week', week)
      .maybeSingle()
    if (w?.write_hint?.trim()) bodyPlaceholder = w.write_hint
  }

  const preselectedPlantId = myPlants.some((p) => p.id === opts.plantId)
    ? opts.plantId!
    : myPlants.length === 1
      ? myPlants[0].id
      : null
  return { myPlants, preselectedPlantId, bodyPlaceholder }
}

/** M-MY-03 게시물 수정 준비. 내 글만(남의 글·없는 글은 notFound). 식물이 삭제된 글은 plant = other(이름만) */
export async function getPostForEdit(id: string): Promise<PostEdit> {
  const { supabase, uid } = await requireUser()
  if (!isUuid(id)) notFound()
  const { data: post } = await supabase
    .from('posts')
    .select('plant_id, plant_name, body, photo_paths, is_private')
    .eq('id', id)
    .eq('user_id', uid)
    .maybeSingle()
  if (!post) notFound()
  const { myPlants } = await getComposeInit()
  return {
    input: {
      photoPaths: post.photo_paths,
      body: post.body,
      plant: post.plant_id
        ? { kind: 'mine', plantId: post.plant_id }
        : { kind: 'other', speciesId: null, name: post.plant_name },
      isPrivate: post.is_private,
    },
    photoUrls: post.photo_paths.map((p) => imageUrl(supabase, p)!),
    myPlants,
  }
}
