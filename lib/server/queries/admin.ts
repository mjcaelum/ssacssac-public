import 'server-only'
import type {
  ApplicantList,
  DeliveryList,
  SeasonForm,
  SeasonListItem,
  ServiceSettings,
  SpeciesFilter,
  SpeciesList,
  SpeciesSource,
  Stage,
  BannerRow,
  SeasonWeeks,
} from '@/types/contracts'
import { notFound } from 'next/navigation'
import { ADMIN_PAGE } from '@/lib/domain/constants'
import { bannerStatus, weekRange } from '@/lib/domain/content'
import { todaySeoul, toSeoulDate } from '@/lib/domain/dates'
import { isDeliveryLate, STAGES } from '@/lib/domain/delivery'
import { maskPhone } from '@/lib/domain/phone'
import { isUuid } from '@/lib/domain/schemas'
import { byWeek, seasonEndDate, seasonPhase } from '@/lib/domain/season'
import { containsPattern } from '@/lib/domain/feed'
import { LETTER_GREETING_DEFAULTS } from '@/lib/domain/letter'
import { speciesEnvironment } from '../plants'
import { imageUrl, requireAdmin, type Supabase } from '../session'

type RangeQuery<R> = {
  range(from: number, to: number): PromiseLike<{ data: R[] | null; count: number | null; error: { code: string } | null }>
}

/**
 * page(1부터)의 ADMIN_PAGE행 + 전체 수(count: 'exact'로 만든 쿼리).
 * 마지막 쪽을 넘는 range는 PostgREST가 416(PGRST103)으로 거절해 count가 비므로, 같은 쿼리를 첫 행으로 다시 물어 개수만 얻는다
 * (빌더는 range를 덮어쓰고 await마다 새로 요청한다).
 */
async function pageOf<R>(query: RangeQuery<R>, page: number): Promise<{ rows: R[]; total: number }> {
  const from = (Math.max(1, Math.floor(page) || 1) - 1) * ADMIN_PAGE
  const res = await query.range(from, from + ADMIN_PAGE - 1)
  if (res.error?.code !== 'PGRST103') return { rows: res.data ?? [], total: res.count ?? 0 }
  const { count } = await query.range(0, 0)
  return { rows: [], total: count ?? 0 }
}

/** A-SS-01: number desc */
export async function listSeasons(): Promise<SeasonListItem[]> {
  const supabase = await requireAdmin()
  const { data } = await supabase
    .from('seasons')
    .select('id, number, start_date, recruit_start, plant_species(name)')
    .order('number', { ascending: false })
  const today = todaySeoul()
  return Promise.all(
    (data ?? []).map(async (s) => {
      const [all, received] = await Promise.all([
        countApplications(supabase, s.id),
        countApplications(supabase, s.id, 'received'),
      ])
      const phase = seasonPhase({ recruitStart: s.recruit_start, startDate: s.start_date }, today)
      return {
        id: s.id,
        number: s.number,
        startDate: s.start_date,
        endDate: seasonEndDate(s.start_date),
        phase: phase === 'before' ? 'upcoming' : phase,
        applicantCount: all,
        receivedCount: received,
        speciesName: s.plant_species?.name ?? '',
      }
    }),
  )
}

async function countApplications(supabase: Supabase, seasonId: string, stage?: Stage): Promise<number> {
  let query = supabase.from('applications').select('id', { count: 'exact', head: true }).eq('season_id', seasonId)
  if (stage) query = query.eq('stage', stage)
  return (await query).count ?? 0
}

/** A-SS-02: 수정이면 season, 새 시즌이면 null. copySources = 다른 시즌들의 돌봄·가이드 채운 주 수 */
export async function getSeasonForm(id?: string): Promise<SeasonForm> {
  const supabase = await requireAdmin()
  const [{ data: seasons }, { data: weeks }, { data: species }] = await Promise.all([
    supabase.from('seasons').select('*').order('number', { ascending: false }),
    supabase.from('season_weeks').select('season_id, care_text, guide_title'),
    supabase.from('plant_species').select('id, name').order('name'),
  ])
  const s = id ? seasons?.find((x) => x.id === id) : undefined
  return {
    season: s
      ? {
          id: s.id,
          number: s.number,
          startDate: s.start_date,
          speciesId: s.species_id,
          recruitStart: s.recruit_start,
          recruitEnd: s.recruit_end,
          applyUrl: s.apply_url,
          contact: s.contact,
        }
      : null,
    copySources: (seasons ?? [])
      .filter((x) => x.id !== id)
      .map((x) => {
        const mine = (weeks ?? []).filter((w) => w.season_id === x.id)
        return {
          id: x.id,
          number: x.number,
          careCount: mine.filter((w) => w.care_text).length,
          guideCount: mine.filter((w) => w.guide_title).length,
        }
      }),
    speciesOptions: species ?? [],
  }
}

/** 시즌 대표 종류 이름(신청 건에 종류가 없을 때) */
async function seasonSpeciesName(supabase: Supabase, seasonId: string): Promise<string> {
  const { data } = await supabase.from('seasons').select('plant_species(name)').eq('id', seasonId).maybeSingle()
  return data?.plant_species?.name ?? ''
}

/** 이름 검색 또는 번호 뒷자리 검색. 값은 PostgREST가 매개변수로 넘기고, like 와일드카드는 이스케이프한다 */
function applicantSearch(q?: string): { col: 'phone' | 'name'; pattern: string } | null {
  const text = q?.trim()
  if (!text) return null
  const digits = text.replace(/[-\s]/g, '')
  if (/^\d+$/.test(digits)) return { col: 'phone', pattern: `%${digits}` }
  return { col: 'name', pattern: containsPattern(text) }
}

/** A-AP-01: page는 1부터, ADMIN_PAGE행씩. matched로 앱 연결 여부를 거르고, counts는 시즌 전체 기준 */
export async function listApplicants(
  seasonId: string,
  opts: { q?: string; page: number; matched?: boolean },
): Promise<ApplicantList> {
  const supabase = await requireAdmin()
  let query = supabase
    .from('applications')
    .select('id, name, phone, stage, user_id, applied_at, plant_species(name)', { count: 'exact' })
    .eq('season_id', seasonId)
  const term = applicantSearch(opts.q)
  if (term) query = term.col === 'phone' ? query.like('phone', term.pattern) : query.ilike('name', term.pattern)
  if (opts.matched !== undefined) query = opts.matched ? query.not('user_id', 'is', null) : query.is('user_id', null)
  const countMatched = supabase
    .from('applications')
    .select('id', { count: 'exact', head: true })
    .eq('season_id', seasonId)
    .not('user_id', 'is', null)
  const [{ rows, total }, fallback, all, matchedRes] = await Promise.all([
    pageOf(query.order('created_at', { ascending: false }).order('id'), opts.page),
    seasonSpeciesName(supabase, seasonId),
    countApplications(supabase, seasonId),
    countMatched,
  ])
  const matched = matchedRes.count ?? 0
  return {
    counts: { all, matched, unmatched: all - matched },
    rows: rows.map((a) => ({
      id: a.id,
      name: a.name,
      phoneMasked: maskPhone(a.phone),
      speciesName: a.plant_species?.name ?? fallback,
      stage: a.stage as Stage,
      matched: a.user_id !== null,
      linkedUserId: a.user_id,
      appliedAt: a.applied_at,
    })),
    total,
  }
}

/**
 * A-DL-01: 탭별 개수 + 행.
 * shortcut: 행은 페이지 없이 한 번에 읽는다(PostgREST 기본 최대 1000행). 한 시즌 신청이 1000명을 넘으면 페이지를 단다.
 */
export async function listDeliveries(
  seasonId: string,
  opts: { stage?: Stage; q?: string },
): Promise<DeliveryList> {
  const supabase = await requireAdmin()
  let query = supabase
    .from('applications')
    .select('id, name, phone, stage, shipped_at, received_at')
    .eq('season_id', seasonId)
  if (opts.stage) query = query.eq('stage', opts.stage)
  const term = applicantSearch(opts.q)
  if (term) query = term.col === 'phone' ? query.like('phone', term.pattern) : query.ilike('name', term.pattern)
  const [{ data }, all, ...byStage] = await Promise.all([
    query.order('created_at', { ascending: false }).order('id'),
    countApplications(supabase, seasonId),
    ...STAGES.map((s) => countApplications(supabase, seasonId, s)),
  ])
  const today = todaySeoul()
  return {
    counts: { all, ...Object.fromEntries(STAGES.map((s, i) => [s, byStage[i]])) } as Record<Stage | 'all', number>,
    rows: (data ?? []).map((a) => ({
      id: a.id,
      name: a.name,
      phoneMasked: maskPhone(a.phone),
      stage: a.stage as Stage,
      shippedAt: a.shipped_at && toSeoulDate(a.shipped_at), // 화면은 날짜만 쓴다. UTC 시각을 자르면 하루 어긋남
      receivedAt: a.received_at && toSeoulDate(a.received_at),
      isLate: isDeliveryLate(a.stage as Stage, a.shipped_at, today),
    })),
  }
}

/** A-ST-01 */
export async function getServiceSettings(): Promise<ServiceSettings> {
  const supabase = await requireAdmin()
  const { data } = await supabase.from('app_settings').select('*').maybeSingle()
  return {
    contact: data?.contact ?? null,
    termsUrl: data?.terms_url ?? null,
    privacyUrl: data?.privacy_url ?? null,
    applyUrl: data?.apply_url ?? null,
  }
}

/** A-CT-03 식물 정보: 이름순, ADMIN_PAGE행씩(page는 1부터). filter seed = 어떤 시즌의 대표 씨앗, admin = 운영자가 직접 추가 */
export async function listSpecies(opts: { q?: string; page: number; filter?: SpeciesFilter }): Promise<SpeciesList> {
  const supabase = await requireAdmin()
  let query = supabase.from('plant_species').select('*, seasons(number)', { count: 'exact' }).order('name')
  const q = opts.q?.trim()
  if (q) query = query.ilike('name', containsPattern(q))
  if (opts.filter === 'admin') query = query.eq('source', 'admin')
  if (opts.filter === 'seed') {
    const { data: seeds } = await supabase.from('seasons').select('species_id')
    query = query.in('id', [...new Set((seeds ?? []).map((s) => s.species_id))])
  }
  const { rows, total } = await pageOf(query, opts.page)
  return {
    total,
    rows: rows.map((s) => ({
      id: s.id,
      name: s.name,
      imagePath: s.image_path,
      imageUrl: imageUrl(supabase, s.image_path),
      sunlight: s.sunlight,
      waterIntervalDays: s.water_interval_days,
      soil: s.soil,
      tempMin: s.temp_min,
      tempMax: s.temp_max,
      winterMin: s.winter_min,
      source: s.source as SpeciesSource,
      seedSeasonNumbers: s.seasons.map((x) => x.number).sort((a, b) => b - a),
    })),
  }
}

/** A-CT-01·02: 시즌의 1~8주 돌봄·가이드(행이 없으면 빈 값), 주차 기간, 0주 "키우는 환경"용 시즌 씨앗 종류 */
export async function getSeasonWeeks(seasonId: string): Promise<SeasonWeeks> {
  const supabase = await requireAdmin()
  if (!isUuid(seasonId)) notFound()
  const { data: season } = await supabase
    .from('seasons')
    .select('number, start_date, letter_greeting_env, letter_greeting_empty, plant_species(*)')
    .eq('id', seasonId)
    .maybeSingle()
  if (!season?.plant_species) notFound()
  const { data: rows } = await supabase.from('season_weeks').select('*').eq('season_id', seasonId)
  return {
    seasonNumber: season.number,
    species: speciesEnvironment(supabase, season.plant_species),
    weeks: byWeek(rows).map((w, i) => {
      const week = i + 1
      return {
        week,
        ...weekRange(season.start_date, week),
        careText: w?.care_text ?? null,
        writeHint: w?.write_hint ?? null,
        guideTitle: w?.guide_title ?? null,
        guideBody: w?.guide_body ?? null,
        guideTodos: w?.guide_todos ?? [],
        greeting: w?.greeting ?? null,
      }
    }),
    // 씨앗 박사 인사(LETTER-GREET): 저장된 원본(null = 기본 문구)과 기본 문구를 따로 준다
    greetings: { env: season.letter_greeting_env, empty: season.letter_greeting_empty },
    greetingDefaults: LETTER_GREETING_DEFAULTS,
  }
}

/** A-CT-04 홈 광고 배너 전체(sort_order 순). status = 노출 중 / 예정 / 지남 / 꺼짐(오늘 서울 기준) */
export async function listBanners(): Promise<BannerRow[]> {
  const supabase = await requireAdmin()
  const { data } = await supabase.from('ad_banners').select('*').order('sort_order').order('created_at')
  const today = todaySeoul()
  return (data ?? []).map((b) => ({
    id: b.id,
    imagePath: b.image_path,
    imageUrl: imageUrl(supabase, b.image_path)!,
    smallText: b.small_text,
    largeText: b.large_text,
    linkUrl: b.link_url,
    startsOn: b.starts_on,
    endsOn: b.ends_on,
    enabled: b.enabled,
    sortOrder: b.sort_order,
    status: bannerStatus({ startsOn: b.starts_on, endsOn: b.ends_on, enabled: b.enabled }, today),
  }))
}
