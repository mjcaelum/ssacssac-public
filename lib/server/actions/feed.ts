'use server'
// 피드 목록 읽기. 무한 스크롤이 브라우저에서 다음 쪽을 부르므로 'use server'로 둔다(서버 컴포넌트에서도 그대로 부른다).
// 공개 글만: feed_posts(security invoker)가 posts RLS 위에서 is_private를 한 번 더 거른다.
import { revalidatePath } from 'next/cache'
import { notFound, redirect } from 'next/navigation'
import {
  fail,
  type FeedQuery,
  type MyPage,
  type NeighborItem,
  type Page,
  type PostThumb,
  type Result,
  type SearchResult,
  type UserFeed,
} from '@/types/contracts'
import { FEED_PAGE, SPECIES_QUERY_MAX } from '@/lib/domain/constants'
import { todaySeoul } from '@/lib/domain/dates'
import {
  containsPattern,
  decodeCursor,
  decodeNeighborCursor,
  encodeNeighborCursor,
  inList,
  latestAfterFilter,
  orOf,
  pageBy,
  popularSince,
  quoteFilterValue,
  toPage,
} from '@/lib/domain/feed'
import { searchTerm } from '@/lib/domain/content'
import { bookmarkSchema, feedQuerySchema, isUuid } from '@/lib/domain/schemas'
import { POST_THUMB_COLS, profileOf, toThumbs } from '../posts'
import { nicknameIds } from '../search'
import { feedSeasonFilters } from '@/lib/domain/season'
import { currentSeasonRow, imageUrl, requireUser, userSession, type Supabase } from '../session'

type FeedArgs = {
  p_sort?: string
  p_since?: string
  p_season?: string
  p_week?: number
  p_species?: string
  p_user?: string
}

const empty: Page<PostThumb> = { items: [], nextCursor: null }

async function feedPage(supabase: Supabase, args: FeedArgs, cursor: string | undefined): Promise<Page<PostThumb>> {
  const popular = args.p_sort === 'popular'
  const after = cursor ? decodeCursor(cursor) : null
  if (cursor && (!after || (popular && after.c === undefined))) return empty
  const { data, error } = await supabase.rpc('feed_posts', {
    ...args,
    ...(after ? { p_after_at: after.t, p_after_id: after.i, ...(popular ? { p_after_cheer: after.c } : {}) } : {}),
    p_limit: FEED_PAGE + 1,
  })
  if (error) throw new Error(`feed_posts: ${error.message}`)
  const { rows, nextCursor } = toPage(data, FEED_PAGE, popular)
  return { items: await toThumbs(supabase, rows), nextCursor }
}

/** M-FD-01 피드 탭 20개씩. cursor = 앞 쪽의 nextCursor. 잘못된 입력·커서는 빈 쪽 */
export async function getFeed(q: FeedQuery, cursor?: string): Promise<Page<PostThumb>> {
  const { supabase } = await requireUser()
  const parsed = feedQuerySchema.safeParse(q)
  if (!parsed.success) return empty
  const v = parsed.data
  const since = popularSince(todaySeoul())
  if (v.filter === 'popular')
    return feedPage(supabase, { p_sort: 'popular', p_since: since, ...(v.species ? { p_species: v.species } : {}) }, cursor)
  if (v.filter === 'all') {
    return feedPage(
      supabase,
      { p_sort: v.sort, ...(v.sort === 'popular' ? { p_since: since } : {}), ...(v.species ? { p_species: v.species } : {}) },
      cursor,
    )
  }
  // season: 시작한 시즌만(getFeedHeader와 같은 규칙), 그 시즌 지금 주차까지
  const { data: season, error } = await supabase.from('seasons').select('id, number, start_date').eq('number', v.season).maybeSingle()
  if (error) throw new Error(`getFeed season: ${error.message}`)
  const filter = season ? feedSeasonFilters([season], todaySeoul())[0] : undefined
  if (!season || !filter || v.week > filter.currentWeek) return empty
  return feedPage(supabase, { p_sort: v.sort, p_season: season.id, p_week: v.week }, cursor)
}

/** M-FD-01 식물 종류 시트: 공개 글의 종류 이름, 가나다순. q가 있으면 그 글자를 포함하는 것 */
export async function getFeedSpeciesOptions(q?: string): Promise<string[]> {
  const { supabase } = await requireUser()
  const term = String(q ?? '').trim().slice(0, SPECIES_QUERY_MAX)
  const { data } = await supabase.rpc('feed_species_labels', term ? { p_q: term } : {})
  return data ?? []
}

/** M-FD-05 다른 사람 피드: 그 사람의 공개 글 최신순. 내 id면 /my, 없는 사람이면 notFound */
export async function getUserFeed(userId: string, cursor?: string): Promise<UserFeed> {
  const { supabase, uid } = await requireUser()
  if (userId === uid) redirect('/my')
  if (!isUuid(userId)) notFound()
  const [profile, posts, bookmark] = await Promise.all([
    profileOf(supabase, userId),
    feedPage(supabase, { p_user: userId }, cursor),
    supabase.from('neighbor_bookmarks').select('target_id').eq('user_id', uid).eq('target_id', userId).maybeSingle(),
  ])
  if (!profile) notFound()
  if (bookmark.error) throw new Error(`getUserFeed bookmark: ${bookmark.error.message}`)
  return { profile, isBookmarked: bookmark.data !== null, posts }
}

/**
 * M-FD-05·M-MY-05 북마크 켜기(insert on conflict do nothing)·끄기(delete). 이미 그 상태여도 ok.
 * 상대에게 알림을 만들지 않는다. 없는 사람(프로필 없음)은 FK 23503 → NOT_FOUND.
 */
export async function setBookmark(userId: string, on: boolean): Promise<Result<{ bookmarked: boolean }>> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  const { supabase, uid } = s
  const parsed = bookmarkSchema.safeParse({ userId, on })
  if (!parsed.success || userId === uid) return fail('INVALID_INPUT')
  const { error } = on
    ? await supabase
        .from('neighbor_bookmarks')
        .upsert({ user_id: uid, target_id: userId }, { onConflict: 'user_id,target_id', ignoreDuplicates: true })
    : await supabase.from('neighbor_bookmarks').delete().eq('user_id', uid).eq('target_id', userId)
  if (error?.code === '23503') return fail('NOT_FOUND')
  if (error) throw new Error(`setBookmark: ${error.message}`)
  revalidatePath('/my')
  revalidatePath('/my/neighbors')
  revalidatePath(`/users/${userId}`)
  return { ok: true, bookmarked: on }
}

/** M-MY-05 내가 북마크한 이웃 20명씩, 최근 공개 글 시각 순(글 없으면 맨 아래). 잘못된 커서는 빈 쪽 */
export async function getBookmarkedNeighbors(cursor?: string): Promise<Page<NeighborItem>> {
  const { supabase } = await requireUser()
  const after = cursor ? decodeNeighborCursor(cursor) : null
  if (cursor && !after) return { items: [], nextCursor: null }
  const [{ data, error }, season] = await Promise.all([
    supabase.rpc('bookmarked_neighbors', {
      ...(after ? { p_after_id: after.i, ...(after.t ? { p_after_at: after.t } : {}) } : {}),
      p_limit: FEED_PAGE + 1,
    }),
    currentSeasonRow(supabase),
  ])
  if (error) throw new Error(`bookmarked_neighbors: ${error.message}`)
  const { rows, nextCursor } = pageBy(data, FEED_PAGE, (last) => encodeNeighborCursor({ t: last.last_post_at, i: last.id }))
  return {
    items: rows.map((r) => ({
      id: r.id,
      nickname: r.nickname,
      avatarUrl: imageUrl(supabase, r.avatar_path),
      participatingSeason: r.participating ? (season?.number ?? null) : null,
      lastPostAt: r.last_post_at,
    })),
    nextCursor,
  }
}

/** M-MY-01 MY: 내 글 전체(공개·나만 보기, isPrivate 표시) 최신순 20개씩 */
export async function getMyPage(cursor?: string): Promise<MyPage> {
  const { supabase, uid } = await requireUser()
  const after = cursor ? decodeCursor(cursor) : null
  let query = supabase
    .from('posts')
    .select(POST_THUMB_COLS)
    .eq('user_id', uid)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(FEED_PAGE + 1)
  if (after) query = query.or(latestAfterFilter(after))
  const [profile, res, bookmarks] = await Promise.all([
    profileOf(supabase, uid),
    cursor && !after ? null : query,
    supabase.from('neighbor_bookmarks').select('target_id', { count: 'exact', head: true }).eq('user_id', uid),
  ])
  if (!profile) redirect('/login') // 프로필 없는 계정(운영자·탈퇴 직후)
  if (res?.error) throw new Error(`getMyPage: ${res.error.message}`)
  const { rows, nextCursor } = toPage(res?.data ?? [], FEED_PAGE, false)
  return { profile, bookmarkCount: bookmarks.count ?? 0, posts: { items: await toThumbs(supabase, rows), nextCursor } }
}

/**
 * M-FD-03 검색: 공개 글만, 내용·식물 이름(별명·종류)·작성자 닉네임에 검색어가 들어 있는 글 최신순 20개씩.
 * 검색어는 searchTerm으로 다듬고 %·_·\ 는 글자로 다룬다. total = 전체 결과 수.
 * shortcut: ilike 전체 훑기. 글이 수만 개를 넘으면 pg_trgm 인덱스를 붙인다.
 * shortcut: 닉네임 일치는 작성자 200명까지만 본다(URL 길이). 닉네임이 겹치는 사용자가 200명을 넘으면 결과·total이 빠진다 → DB 함수 안에서 조인으로 옮긴다.
 */
export async function searchPosts(q: string, cursor?: string): Promise<SearchResult> {
  const { supabase } = await requireUser()
  const term = searchTerm(q)
  const after = cursor ? decodeCursor(cursor) : null
  if (!term || (cursor && !after)) return { items: [], nextCursor: null, total: 0 }
  const pattern = quoteFilterValue(containsPattern(term))
  const ids = await nicknameIds(supabase, 'profile_cards', containsPattern(term))
  const match = orOf([
    `body.ilike.${pattern}`,
    `plant_name.ilike.${pattern}`,
    `species_label.ilike.${pattern}`,
    inList('user_id', ids),
  ])

  let query = supabase
    .from('posts')
    .select(POST_THUMB_COLS)
    .eq('is_private', false)
    .is('hidden_at', null)
    .or(match)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(FEED_PAGE + 1)
  if (after) query = query.or(latestAfterFilter(after))
  const [res, counted] = await Promise.all([
    query,
    supabase.from('posts').select('id', { count: 'exact', head: true }).eq('is_private', false).is('hidden_at', null).or(match),
  ])
  if (res.error) throw new Error(`searchPosts: ${res.error.message}`)
  const { rows, nextCursor } = toPage(res.data, FEED_PAGE, false)
  return { items: await toThumbs(supabase, rows), nextCursor, total: counted.count ?? 0 }
}
