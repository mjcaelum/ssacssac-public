'use server'
// 모임 글(M-C-04)·응원·댓글(M-C-09). 사용자 세션 + RLS로 쓰고 DB(RPC·트리거)가 한 번 더 막는다. DB 오류 메시지 = 오류 코드(dbErrorCode).
import { revalidatePath } from 'next/cache'
import { fail, type ErrorCode, type GroupComment, type GroupPostInput, type Result } from '@/types/contracts'
import { commentBodySchema, groupPostInputSchema, isUuid } from '@/lib/domain/schemas'
import { isOwnPath } from '@/lib/domain/storage-paths'
import { failFrom } from '../errors'
import { chipOf, chipsFor, commentOf } from '../posts'
import { revalidateGroup } from '../revalidate'
import { removeOwnFiles } from '../storage'
import { userSession, type Supabase } from '../session'


// ── M-C-04 글 · M-C-09 응원·댓글 ──

/** M-C-04 글 올리기. 글 1~500, 사진 0~4(createUploadUrl('group-post')). 공지는 모임장만 */
export async function createGroupPost(id: string, input: GroupPostInput): Promise<Result<{ postId: string }>> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(id)) return fail('NOT_FOUND')
  const parsed = groupPostInputSchema.safeParse(input)
  if (!parsed.success || !parsed.data.photoPaths.every((p) => isOwnPath(p, s.uid, 'group-posts'))) return fail('INVALID_INPUT')
  const v = parsed.data
  const postId = crypto.randomUUID()
  const { error } = await s.supabase
    .from('group_posts')
    .insert({ id: postId, group_id: id, board_id: v.boardId, user_id: s.uid, body: v.body, photo_paths: v.photoPaths })
  if (error) return failFrom('createGroupPost', error)
  revalidateGroup(id)
  return { ok: true, postId }
}

/** 내 글 수정(게시판·글·사진). 빠진 사진 파일은 지운다 */
export async function updateGroupPost(postId: string, input: GroupPostInput): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(postId)) return fail('NOT_FOUND')
  const parsed = groupPostInputSchema.safeParse(input)
  if (!parsed.success || !parsed.data.photoPaths.every((p) => isOwnPath(p, s.uid, 'group-posts'))) return fail('INVALID_INPUT')
  const v = parsed.data
  const { data: old } = await s.supabase
    .from('group_posts')
    .select('group_id, photo_paths')
    .eq('id', postId)
    .eq('user_id', s.uid)
    .maybeSingle()
  if (!old) return fail('NOT_FOUND')
  const { error } = await s.supabase
    .from('group_posts')
    .update({ board_id: v.boardId, body: v.body, photo_paths: v.photoPaths, edited_at: new Date().toISOString() })
    .eq('id', postId)
    .eq('user_id', s.uid)
  if (error) return failFrom('updateGroupPost', error)
  await removeOwnFiles(s.uid, 'group-posts', old.photo_paths.filter((p) => !v.photoPaths.includes(p)))
  revalidateGroup(old.group_id)
  revalidatePath(`/groups/${old.group_id}/posts/${postId}`)
  return { ok: true }
}

/** 글 삭제(본인·모임장, 열린 모임만). 사진 파일도 지운다(모임장이 지운 남의 글도 작성자 경로만) */
export async function deleteGroupPost(postId: string): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(postId)) return fail('NOT_FOUND')
  const { data, error } = await s.supabase.from('group_posts').delete().eq('id', postId).select('group_id, user_id, photo_paths')
  if (error) return failFrom('deleteGroupPost', error)
  if (!data.length) return fail(await closedOr404(s.supabase, postId)) // 없는 글·권한 없음·닫힌 모임(RLS)
  await removeOwnFiles(data[0].user_id, 'group-posts', data[0].photo_paths)
  revalidateGroup(data[0].group_id)
  return { ok: true }
}

/** M-C-09 응원 토글(멤버만, 열린 모임) */
export async function toggleGroupCheer(postId: string): Promise<Result<{ cheered: boolean; cheerCount: number }>> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(postId)) return fail('NOT_FOUND')
  const { data: removed } = await s.supabase.from('group_post_cheers').delete().eq('post_id', postId).eq('user_id', s.uid).select('post_id')
  let cheered = false
  if (!removed?.length) {
    const { error } = await s.supabase.from('group_post_cheers').insert({ post_id: postId, user_id: s.uid })
    if (error && error.code !== '23505') return failFrom('toggleGroupCheer', error)
    cheered = true
  }
  const { data: post } = await s.supabase.from('group_posts').select('group_id, cheer_count').eq('id', postId).maybeSingle()
  if (!post) return fail('NOT_FOUND')
  revalidatePath(`/groups/${post.group_id}/posts/${postId}`)
  return { ok: true, cheered, cheerCount: post.cheer_count }
}

/** M-C-09 댓글 1~200자(멤버만, 열린 모임). 수정 없음 */
export async function addGroupComment(postId: string, body: string): Promise<Result<{ comment: GroupComment }>> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(postId)) return fail('NOT_FOUND')
  const parsed = commentBodySchema.safeParse(body)
  if (!parsed.success) return fail('INVALID_INPUT')
  const { data, error } = await s.supabase
    .from('group_comments')
    .insert({ post_id: postId, user_id: s.uid, body: parsed.data })
    .select('id, body, created_at')
    .single()
  if (error) return failFrom('addGroupComment', error)
  const chips = await chipsFor(s.supabase, [s.uid])
  return { ok: true, comment: commentOf({ ...data, user_id: s.uid }, chipOf(chips, s.uid), s.uid) }
}

/** 삭제가 0행일 때: 읽을 수 있는 글이고 모임이 닫혔으면 GROUP_CLOSED, 아니면 NOT_FOUND */
async function closedOr404(supabase: Supabase, postId: string): Promise<ErrorCode> {
  const { data } = await supabase.from('group_posts').select('groups(status)').eq('id', postId).maybeSingle()
  return data?.groups?.status === 'closed' ? 'GROUP_CLOSED' : 'NOT_FOUND'
}

/** M-C-09 댓글 삭제(본인·모임장·운영자, 열린 모임만) */
export async function deleteGroupComment(commentId: string): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (!isUuid(commentId)) return fail('NOT_FOUND')
  const { data, error } = await s.supabase.from('group_comments').delete().eq('id', commentId).select('post_id')
  if (error) return failFrom('deleteGroupComment', error)
  if (!data.length) {
    const { data: c } = await s.supabase.from('group_comments').select('post_id').eq('id', commentId).maybeSingle()
    return fail(c ? await closedOr404(s.supabase, c.post_id) : 'NOT_FOUND')
  }
  return { ok: true }
}
