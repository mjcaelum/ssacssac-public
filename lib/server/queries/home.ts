import 'server-only'
import { toFirstMission } from '@/lib/domain/mission'
import type { AdBannerItem, DeliveryStatus, GroupCard, HomeData, HomeSlot, LetterCard, PostThumb, Stage } from '@/types/contracts'
import { addDays, todaySeoul } from '@/lib/domain/dates'
import { homeSlot, letterCard } from '@/lib/domain/home-slot'
import { seasonWeek } from '@/lib/domain/season'
import { isDeliveryLate } from '@/lib/domain/delivery'
import { HOME_GROUPS, HOME_PLANTS, POPULAR_LIMIT, SEASON_LAST_DAY } from '@/lib/domain/constants'
import { popularSince } from '@/lib/domain/feed'
import { sortForHome } from '@/lib/domain/plants'
import { myPlantCards } from '../plants'
import { toThumbs } from '../posts'
import { toGroupCards } from '../groups'
import { contactFor, currentSeasonRow, imageUrl, myCurrentApplication, requireUser, type Supabase } from '../session'

/** M-HM-01·02 홈 */
export async function getHomeData(): Promise<HomeData> {
  const { supabase, uid } = await requireUser()
  const [mine, unread, plants, popularPosts, myGroups, adBanners, { data: profile }] = await Promise.all([
    myCurrentApplication(supabase, uid),
    supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', uid).is('read_at', null),
    myPlantCards(supabase, uid),
    popular(supabase),
    homeGroups(supabase),
    liveBanners(supabase),
    supabase.from('profiles').select('first_mission').eq('id', uid).maybeSingle(),
  ])
  const { slot, letter } = await seasonNotice(supabase, uid, mine !== null)
  const waiting = mine !== null && mine.app.stage !== 'received'
  return {
    hasUnreadNotifications: (unread.count ?? 0) > 0,
    delivery: waiting
      ? {
          stage: mine.app.stage as Exclude<Stage, 'received'>,
          isLate: isDeliveryLate(mine.app.stage as Stage, mine.app.shipped_at, todaySeoul()),
          contact: await contactFor(supabase, mine.season.contact),
        }
      : null,
    myPlants: sortForHome(plants).slice(0, HOME_PLANTS),
    emptyPlantsText: waiting ? 'waiting' : 'register',
    slot,
    letterCard: letter,
    popularPosts,
    myGroups,
    adBanners,
    firstMission: profile ? toFirstMission(profile.first_mission) : null,
  }
}

/**
 * 확성기 배너 자리의 시즌 안내 + 싹싹레터 카드(02-contracts homeSlot 규칙 v1.6, lib/domain/home-slot).
 * isApplicant = 진행 중 시즌 신청 명단에 내가 있는가
 */
async function seasonNotice(
  supabase: Supabase,
  uid: string,
  isApplicant: boolean,
): Promise<{ slot: HomeSlot | null; letter: LetterCard | null }> {
  const today = todaySeoul()
  const [current, { data: seedPlants }, { data: next }, { data: lastEnded }] = await Promise.all([
    currentSeasonRow(supabase),
    supabase.from('plants').select('id, seed_season_id, created_at').eq('user_id', uid).not('seed_season_id', 'is', null),
    supabase.from('seasons').select('*').gt('recruit_start', today).order('recruit_start').limit(1).maybeSingle(),
    supabase.from('seasons').select('*').lt('start_date', addDays(today, -SEASON_LAST_DAY)).order('start_date', { ascending: false }).limit(1).maybeSingle(),
  ])
  let careText: string | null = null
  if (current && current.start_date <= today) {
    const week = seasonWeek(current.start_date, today)
    const { data: w } = await supabase.from('season_weeks').select('care_text').eq('season_id', current.id).eq('week', week).maybeSingle()
    careText = w?.care_text ?? null
  }
  const info = (s: NonNullable<typeof current>) => ({
    id: s.id,
    number: s.number,
    recruitStart: s.recruit_start,
    recruitEnd: s.recruit_end,
    startDate: s.start_date,
    applyUrl: s.apply_url,
  })
  const seeds = (seedPlants ?? []).map((p) => ({ id: p.id, seasonId: p.seed_season_id!, createdAt: p.created_at }))
  return {
    slot: homeSlot({
      today,
      current: current && info(current),
      isApplicant,
      seedPlants: seeds,
      lastEnded: lastEnded && { id: lastEnded.id, number: lastEnded.number, startDate: lastEnded.start_date },
      next: next && info(next),
    }),
    letter: letterCard({ today, current: current && info(current), seedPlants: seeds, careText }),
  }
}

/** 홈 내 소모임: 가입한 운영 중 모임, 최근 글 순 HOME_GROUPS개 */
async function homeGroups(supabase: Supabase): Promise<GroupCard[]> {
  const { data, error } = await supabase.rpc('my_groups', { p_limit: HOME_GROUPS, p_open_only: true })
  if (error) throw new Error(`my_groups: ${error.message}`)
  return toGroupCards(supabase, data)
}

/** 홈 광고 배너: 노출 토글이 켜져 있고 오늘(서울)이 노출 기간 안, sort_order 순 */
async function liveBanners(supabase: Supabase): Promise<AdBannerItem[]> {
  const today = todaySeoul()
  const { data } = await supabase
    .from('ad_banners')
    .select('id, image_path, small_text, large_text, link_url')
    .eq('enabled', true)
    .lte('starts_on', today)
    .gte('ends_on', today)
    .order('sort_order')
    .order('created_at')
  return (data ?? []).map((b) => ({
    id: b.id,
    imageUrl: imageUrl(supabase, b.image_path)!,
    smallText: b.small_text,
    largeText: b.large_text,
    linkUrl: b.link_url,
  }))
}

/** 다른 싹싹이 구경하기: 최근 7일(서울) 공개·숨기지 않은 글, 응원 많은 순(같으면 최신) 10개 */
async function popular(supabase: Supabase): Promise<PostThumb[]> {
  const { data, error } = await supabase.rpc('feed_posts', {
    p_sort: 'popular',
    p_since: popularSince(todaySeoul()),
    p_limit: POPULAR_LIMIT,
  })
  if (error) throw new Error(`popular: ${error.message}`)
  return toThumbs(supabase, data)
}

/** M-HM-03 배송 현황. 진행 중 시즌 신청 건이 없으면 null(화면이 /home으로) */
export async function getDeliveryStatus(): Promise<DeliveryStatus | null> {
  const { supabase, uid } = await requireUser()
  const mine = await myCurrentApplication(supabase, uid)
  if (!mine) return null
  const { app, season, species } = mine
  const stage = app.stage as Stage
  return {
    seasonNumber: season.number,
    speciesName: species?.name ?? '',
    speciesImageUrl: imageUrl(supabase, species?.image_path ?? null),
    stage,
    appliedAt: app.applied_at,
    preparingAt: app.preparing_at,
    shippedAt: app.shipped_at,
    receivedAt: app.received_at,
    isLate: isDeliveryLate(stage, app.shipped_at, todaySeoul()),
    contact: await contactFor(supabase, season.contact),
  }
}
