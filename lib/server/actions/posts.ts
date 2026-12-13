'use server'
// 게시물·응원·댓글 동작(M-MY-02, M-FD-02). 사용자 세션 + RLS로 쓴다.
// 씨앗의 숲 태그(seed_season_id)·사진 경로·식물 주인 검사는 DB 트리거 posts_guard도 한다(마이그레이션 m3_feed).
import { revalidatePath } from 'next/cache'
import { fail, type ErrorCode, type MissionId, type PostComment, type PostInput, type Result, type SuggestAddPlant } from '@/types/contracts'
import { MAX_PLANTS } from '@/lib/domain/constants'
import { plantChanged } from '@/lib/domain/content'
import { commentBodySchema, isUuid, postInputSchema } from '@/lib/domain/schemas'
import { isOwnPath } from '@/lib/domain/storage-paths'
import { plantCount } from '../plants'
import { chipOf, chipsFor, commentOf } from '../posts'
import { revalidatePost, revalidatePostLists } from '../revalidate'
import { removeOwnFiles } from '../storage'
import { userSession, type Supabase } from '../session'
import { trackMission } from '../mission'

/** 기록의 식물 → 스냅숏. 내 식물: 별명·종류 이름(없으면 NOT_FOUND). 직접 입력: 목록 종류면 그 이름(없으면 INVALID_INPUT), 아니면 적은 이름 */
async function plantSnapshot(
  supabase: Supabase,
  plant: PostInput['plant'],
): Promise<{ plant_id: string | null; plant_name: string; species_label: string } | ErrorCode> {
  if (plant.kind === 'mine') {
    const { data: p } = await supabase
      .from('plants')
      .select('id, nickname, custom_species, plant_species(name)')
      .eq('id', plant.plantId)
      .maybeSingle()
    if (!p) return 'NOT_FOUND'
    return { plant_id: p.id, plant_name: p.nickname, species_label: p.plant_species?.name ?? p.custom_species ?? p.nickname }
  }
  let name = plant.name
  if (plant.speciesId) {
    const { data: sp } = await supabase.from('plant_species').select('name').eq('id', plant.speciesId).maybeSingle()
    if (!sp) return 'INVALID_INPUT'
    name = sp.name
  }
  return { plant_id: null, plant_name: name, species_label: name }
}

/** M-MY-02 새 기록. 사진은 createUploadUrl('post')로 먼저 올린 내 경로 1~4장 */
export async function createPost(input: PostInput): Promise<Result<{ id: string; suggestAddPlant: SuggestAddPlant | null; missionDone?: MissionId }>> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  const parsed = postInputSchema.safeParse(input)
  if (!parsed.success) return fail('INVALID_INPUT')
  const v = parsed.data
  if (!v.photoPaths.every((p) => isOwnPath(p, s.uid, 'posts'))) return fail('INVALID_INPUT')

  const snap = await plantSnapshot(s.supabase, v.plant)
  if (typeof snap === 'string') return fail(snap)
  const plantId = snap.plant_id
  let suggest: SuggestAddPlant | null = null
  // 직접 입력은 자동 등록하지 않고 "내 식물로 추가할까요?"만 돌려준다
  if (v.plant.kind !== 'mine' && (await plantCount(s.supabase, s.uid)) < MAX_PLANTS) {
    suggest = { speciesId: v.plant.speciesId, name: snap.plant_name }
  }

  const missionDone = await trackMission(s.supabase, s.uid, 'firstRecord')
  const { data, error } = await s.supabase
    .from('posts')
    .insert({
      user_id: s.uid,
      ...snap,
      body: v.body,
      photo_paths: v.photoPaths,
      is_private: v.isPrivate,
    })
    .select('id')
    .single()
  if (error) return fail(error.message === 'NOT_FOUND' ? 'NOT_FOUND' : 'INVALID_INPUT')
  revalidatePostLists([plantId])
  return { ok: true, id: data.id, suggestAddPlant: suggest, missionDone: await missionDone() }
}

/** M-FD-02 응원 토글. 볼 수 없는 글(남의 나만 보기·없는 글)은 NOT_FOUND */
export async function toggleCheer(postId: string): Promise<Result<{ cheered: boolean; cheerCount: number; missionDone?: MissionId }>> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(postId)) return fail('NOT_FOUND')
  const { data: removed } = await s.supabase.from('cheers').delete().eq('post_id', postId).eq('user_id', s.uid).select('post_id')
  let cheered = false
  let missionDone: MissionId | undefined
  if (!removed?.length) {
    const done = await trackMission(s.supabase, s.uid, 'cheer')
    const { error } = await s.supabase.from('cheers').insert({ post_id: postId, user_id: s.uid })
    if (error && error.code !== '23505') return fail('NOT_FOUND') // RLS: 볼 수 없는 글
    cheered = true
    missionDone = await done() // 내 글 응원은 트리거가 완료로 치지 않는다
  }
  const { data: post } = await s.supabase.from('posts').select('cheer_count').eq('id', postId).maybeSingle()
  if (!post) return fail('NOT_FOUND')
  revalidatePath(`/posts/${postId}`)
  return { ok: true, cheered, cheerCount: post.cheer_count, missionDone }
}

/** M-FD-02 댓글 1~200자. 수정은 없다 */
export async function addComment(postId: string, body: string): Promise<Result<{ comment: PostComment }>> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(postId)) return fail('NOT_FOUND')
  const parsed = commentBodySchema.safeParse(body)
  if (!parsed.success) return fail('INVALID_INPUT')
  const { data, error } = await s.supabase
    .from('comments')
    .insert({ post_id: postId, user_id: s.uid, body: parsed.data })
    .select('id, body, created_at')
    .single()
  if (error) return fail(error.code === '23514' ? 'INVALID_INPUT' : 'NOT_FOUND') // RLS·FK: 볼 수 없는 글
  const chips = await chipsFor(s.supabase, [s.uid])
  revalidatePath(`/posts/${postId}`)
  return { ok: true, comment: commentOf({ ...data, user_id: s.uid }, chipOf(chips, s.uid), s.uid) }
}

/** M-FD-02 내 댓글 삭제(확인 팝업 뒤) */
export async function deleteComment(commentId: string): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(commentId)) return fail('NOT_FOUND')
  const { data } = await s.supabase.from('comments').delete().eq('id', commentId).eq('user_id', s.uid).select('post_id')
  if (!data?.length) return fail('NOT_FOUND')
  revalidatePath(`/posts/${data[0].post_id}`)
  return { ok: true }
}

/**
 * 기록 사진 파일을 지운다. 그 사진을 대표 사진으로 쓰던 내 식물은 먼저 기본 그림(photo_path null)으로 돌린다
 * (setPlantPhoto kind 'post'는 게시물 사진 경로를 그대로 쓴다, QA M2 F1). 돌린 식물 id를 돌려준다.
 */
async function removePostPhotos(s: { supabase: Supabase; uid: string }, paths: string[]): Promise<string[]> {
  if (paths.length === 0) return []
  const { data } = await s.supabase
    .from('plants')
    .update({ photo_path: null })
    .eq('user_id', s.uid)
    .in('photo_path', paths)
    .select('id')
  await removeOwnFiles(s.uid, 'posts', paths)
  const ids = (data ?? []).map((p) => p.id)
  if (ids.length) revalidatePath('/manage')
  return ids
}

/**
 * M-MY-03 게시물 수정(내 글만). 응원·댓글 유지, edited_at = now.
 * 식물이 그대로면 이름 스냅숏을 두고, 바뀌면 새 식물로 다시 쓴다. seed_season_id는 보내지 않고 DB 트리거 posts_guard가 정한다
 * (직접 입력 식물로 바꿀 때만 null을 보내 태그를 지운다). 빠진 사진 파일은 지운다.
 */
export async function updatePost(id: string, input: PostInput): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(id)) return fail('NOT_FOUND')
  const parsed = postInputSchema.safeParse(input)
  if (!parsed.success) return fail('INVALID_INPUT')
  const v = parsed.data
  if (!v.photoPaths.every((p) => isOwnPath(p, s.uid, 'posts'))) return fail('INVALID_INPUT')
  const { data: old } = await s.supabase
    .from('posts')
    .select('plant_id, plant_name, photo_paths')
    .eq('id', id)
    .eq('user_id', s.uid)
    .maybeSingle()
  if (!old) return fail('NOT_FOUND')

  const patch: {
    body: string
    photo_paths: string[]
    is_private: boolean
    edited_at: string
    plant_id?: string | null
    plant_name?: string
    species_label?: string
    seed_season_id?: null
  } = { body: v.body, photo_paths: v.photoPaths, is_private: v.isPrivate, edited_at: new Date().toISOString() }

  if (plantChanged({ plantId: old.plant_id, plantName: old.plant_name }, v.plant)) {
    const snap = await plantSnapshot(s.supabase, v.plant)
    if (typeof snap === 'string') return fail(snap)
    Object.assign(patch, snap, v.plant.kind === 'mine' ? {} : { seed_season_id: null })
  }

  const { data, error } = await s.supabase.from('posts').update(patch).eq('id', id).eq('user_id', s.uid).select('id')
  if (error) return fail(error.message === 'NOT_FOUND' ? 'NOT_FOUND' : 'INVALID_INPUT')
  if (!data?.length) return fail('NOT_FOUND')
  const cleared = await removePostPhotos(s, old.photo_paths.filter((p) => !v.photoPaths.includes(p)))
  revalidatePost(id, [old.plant_id, patch.plant_id ?? null, ...cleared])
  return { ok: true }
}

/** M-MY-04 공개 ↔ 나만 보기(내 글만). 수정됨 표시는 하지 않는다 */
export async function setPostVisibility(id: string, isPrivate: boolean): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (typeof isPrivate !== 'boolean') return fail('INVALID_INPUT')
  if (!isUuid(id)) return fail('NOT_FOUND')
  const { data } = await s.supabase
    .from('posts')
    .update({ is_private: isPrivate })
    .eq('id', id)
    .eq('user_id', s.uid)
    .select('plant_id')
  if (!data?.length) return fail('NOT_FOUND')
  revalidatePost(id, [data[0].plant_id])
  return { ok: true }
}

/** M-MY-04 게시물 삭제(내 글만, 되돌릴 수 없음). 응원·댓글·알림은 cascade, 사진 파일도 지운다. 화면은 성공 뒤 /my */
export async function deletePost(id: string): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(id)) return fail('NOT_FOUND')
  const { data } = await s.supabase.from('posts').delete().eq('id', id).eq('user_id', s.uid).select('plant_id, photo_paths')
  if (!data?.length) return fail('NOT_FOUND')
  const cleared = await removePostPhotos(s, data[0].photo_paths)
  revalidatePost(id, [data[0].plant_id, ...cleared])
  return { ok: true }
}
