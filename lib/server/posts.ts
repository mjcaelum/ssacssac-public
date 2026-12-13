import 'server-only'
import type { PostComment, PostThumb, SeedTag, UserChip } from '@/types/contracts'
import { BODY_PREVIEW } from '@/lib/domain/constants'
import { todaySeoul, toSeoulDate } from '@/lib/domain/dates'
import { postSeedTag } from '@/lib/domain/plants'
import { seasonRef } from './plants'
import { currentSeasonRow, imageUrl, type Supabase } from './session'

/** 게시물 격자 칸(PostThumb)에 필요한 열. 행 타입은 PostRow */
export const POST_THUMB_COLS = 'id, user_id, photo_paths, plant_name, body, is_private, cheer_count, comment_count, seed_season_id, created_at'

type PostRow = {
  id: string
  user_id: string
  photo_paths: string[]
  plant_name: string
  body: string
  is_private: boolean
  cheer_count: number
  comment_count: number
  seed_season_id: string | null
  created_at: string
}

/** 작성자 칩. profile_cards는 posts에 끼워 넣을 수 없어 id 묶음으로 한 번에 읽는다 */
export async function chipsFor(supabase: Supabase, ids: string[]): Promise<Map<string, UserChip>> {
  const unique = [...new Set(ids)]
  if (unique.length === 0) return new Map()
  const { data } = await supabase.from('profile_cards').select('id, nickname, avatar_path').in('id', unique)
  return new Map(
    (data ?? []).map((p) => [p.id!, { id: p.id!, nickname: p.nickname ?? '', avatarUrl: imageUrl(supabase, p.avatar_path) }]),
  )
}

/** 게시물 seed_season_id → 시즌 태그 계산기. 시즌은 몇 개뿐이라 전부 읽는다 */
export async function seedTagger(supabase: Supabase): Promise<(seasonId: string | null, createdAt: string) => SeedTag | null> {
  const [{ data }, current] = await Promise.all([
    supabase.from('seasons').select('id, number, start_date, recruit_start'),
    currentSeasonRow(supabase),
  ])
  const byId = new Map((data ?? []).map((s) => [s.id, seasonRef(s)]))
  const today = todaySeoul()
  return (seasonId, createdAt) =>
    seasonId ? postSeedTag(byId.get(seasonId) ?? null, toSeoulDate(createdAt), current?.id ?? null, today) : null
}

/** 프로필 카드를 못 읽은 사람(탈퇴 등)의 빈 칩 */
export const unknownChip = (id: string): UserChip => ({ id, nickname: '', avatarUrl: null })

/** chipsFor 결과에서 한 사람. 없으면 빈 칩 */
export const chipOf = (chips: Map<string, UserChip>, id: string): UserChip => chips.get(id) ?? unknownChip(id)

/** 게시물 행 하나 → PostThumb. 작성자 칩·시즌 태그는 부르는 쪽이 정한다(목록은 toThumbs, 식물 상세는 나·조인한 시즌) */
export function thumbOf(
  supabase: Supabase,
  r: Pick<PostRow, 'id' | 'photo_paths' | 'plant_name' | 'cheer_count' | 'comment_count' | 'is_private' | 'body'>,
  author: UserChip,
  seedTag: SeedTag | null,
): PostThumb {
  return {
    id: r.id,
    photoUrl: imageUrl(supabase, r.photo_paths[0])!,
    plantName: r.plant_name,
    author,
    cheerCount: r.cheer_count,
    commentCount: r.comment_count,
    seedTag,
    isPrivate: r.is_private,
    bodyPreview: r.body.slice(0, BODY_PREVIEW),
  }
}

/** 댓글 행 → PostComment(모임 댓글 GroupComment도 같은 모양) */
export function commentOf(
  c: { id: string; user_id: string; body: string; created_at: string },
  author: UserChip,
  viewerId: string,
): PostComment {
  return { id: c.id, author, body: c.body, createdAt: c.created_at, isMine: c.user_id === viewerId }
}

/** 프로필 칩 + "시즌 N 참여 중"(M-FD-05·M-MY-01). 프로필 카드를 못 읽으면 null */
export async function profileOf(supabase: Supabase, userId: string): Promise<(UserChip & { participatingSeason: number | null }) | null> {
  const [chips, participating] = await Promise.all([
    chipsFor(supabase, [userId]),
    supabase.rpc('is_current_participant', { uid: userId }),
  ])
  const chip = chips.get(userId)
  if (!chip) return null
  const season = participating.data === true ? await currentSeasonRow(supabase) : null
  return { ...chip, participatingSeason: season?.number ?? null }
}

/** 게시물 행 → PostThumb(격자 칸·인기 게시물) */
export async function toThumbs(supabase: Supabase, rows: PostRow[]): Promise<PostThumb[]> {
  if (rows.length === 0) return []
  const [chips, tag] = await Promise.all([chipsFor(supabase, rows.map((r) => r.user_id)), seedTagger(supabase)])
  return rows.map((r) => thumbOf(supabase, r, chipOf(chips, r.user_id), tag(r.seed_season_id, r.created_at)))
}
