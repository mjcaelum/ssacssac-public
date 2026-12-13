'use server'
// M-MY-01 프로필 사진, M-ST-01 설정(닉네임·우리 동네·로그아웃·회원 탈퇴). 모두 세션의 본인만 바꾼다(인자로 사용자 id를 받지 않는다).
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { fail, type RegionOption, type Result } from '@/types/contracts'
import { createServerClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { REGION_QUERY_MAX } from '@/lib/domain/constants'
import { isOwnPath } from '@/lib/domain/storage-paths'
import { nicknameSchema } from '@/lib/domain/schemas'
import { searchRegions as searchRegionsQuery } from '../queries/regions'
import { removeAllUserFiles, removeFiles, removeOwnFiles } from '../storage'
import { imageUrl, isAdmin, userIdOf, userSession } from '../session'

/** M-MY-01 프로필 사진. path = createUploadUrl('avatar')로 올린 내 경로, null = 기본 이미지. 이전 사진 파일은 지운다 */
export async function setAvatar(path: string | null): Promise<Result<{ avatarUrl: string | null }>> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (path !== null && (typeof path !== 'string' || !isOwnPath(path, s.uid, 'avatar'))) return fail('INVALID_INPUT')
  const { data: old } = await s.supabase.from('profiles').select('avatar_path').eq('id', s.uid).maybeSingle()
  if (!old) return fail('NOT_FOUND')
  const { error } = await s.supabase.from('profiles').update({ avatar_path: path }).eq('id', s.uid)
  if (error) throw new Error(`setAvatar: ${error.message}`)
  if (old.avatar_path !== path) await removeOwnFiles(s.uid, 'avatar', [old.avatar_path])
  revalidatePath('/my')
  return { ok: true, avatarUrl: imageUrl(s.supabase, path) }
}

/** M-ST-01 닉네임 2~12자(앞뒤 공백 제거) */
export async function updateNickname(nickname: string): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  const parsed = nicknameSchema.safeParse(nickname)
  if (!parsed.success) return fail('INVALID_INPUT')
  const { data, error } = await s.supabase.from('profiles').update({ nickname: parsed.data }).eq('id', s.uid).select('id')
  if (error) return fail('INVALID_INPUT')
  if (!data?.length) return fail('NOT_FOUND')
  revalidatePath('/settings')
  revalidatePath('/my')
  return { ok: true }
}

/** M-ST-01 우리 동네(시·군·구 코드). null = 고르지 않음. 없는 코드는 INVALID_INPUT(FK) */
export async function setRegion(code: string | null): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (code !== null && (typeof code !== 'string' || !/^[0-9A-Za-z]{1,20}$/.test(code))) return fail('INVALID_INPUT')
  const { data, error } = await s.supabase.from('profiles').update({ region_code: code }).eq('id', s.uid).select('id')
  if (error) return fail('INVALID_INPUT')
  if (!data?.length) return fail('NOT_FOUND')
  revalidatePath('/settings')
  return { ok: true }
}

/** M-ST-01 우리 동네 시트: 입력할 때마다 부른다(integration-dev의 서버 조회를 감싼 동작) */
export async function searchRegions(q: string): Promise<RegionOption[]> {
  return searchRegionsQuery(String(q ?? '').slice(0, REGION_QUERY_MAX))
}

/** M-ST-01 로그아웃 후 /login */
export async function signOut(pushToken?: string | null): Promise<void> {
  const supabase = await createServerClient()
  // 앱이면 이 기기 토큰을 지워 다음 로그인 사용자에게 푸시가 가지 않게 한다. 세션이 있어야 하고 본인 행만 지운다
  if (typeof pushToken === 'string') {
    const uid = await userIdOf(supabase)
    if (uid) {
      const { error } = await createAdminClient().from('push_tokens').delete().eq('token', pushToken).eq('user_id', uid)
      if (error) console.error('signOut: 푸시 토큰 삭제 실패', error.message)
    }
  }
  await supabase.auth.signOut()
  redirect('/login')
}

/**
 * M-ST-01 회원 탈퇴(되돌릴 수 없음). 지우는 대상은 세션의 사용자 하나뿐이다.
 * 1) 모든 기기 세션 끊기(signOut global, 이 브라우저 쿠키 포함) 뒤 auth 사용자 삭제(service role) → cascade: profiles·plants·watering_logs·posts(+그 글의 응원·댓글·알림)·
 *    내가 남긴 응원·댓글(+그 알림)·내 알림·돌봄 누름·이웃 북마크(내가 한 것과 나를 북마크한 것 모두) 삭제.
 *    applications.user_id는 null(신청 명단은 운영자 화면에 남음). 실패하면 오류(사진·계정은 그대로, 다시 로그인하면 됨)
 * 2) 계정이 지워진 뒤에만 Storage users/{uid}/ 아래 사진(게시물·식물·프로필)과 혼자인 모임 사진 삭제(QA FM X1).
 *    여기서 실패하면 계정은 이미 없으므로 로그만 남기고 성공으로 돌려준다
 * 3) 화면은 성공 뒤 /login
 * 운영자 계정은 이 경로로 지우지 않는다(FORBIDDEN).
 */
export async function deleteAccount(): Promise<Result> {
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  if (await isAdmin(s.supabase)) return fail('FORBIDDEN')
  // 혼자인 모임은 계정 삭제 cascade로 사라지므로 그 사진 경로는 지우기 전에 모아 둔다
  const soloGroupPaths = await soloGroupFilePaths(s.uid)
  // 지우기 전에 모든 기기의 세션(refresh 토큰)을 끊고 이 브라우저 쿠키도 지운다(QA M4 E2).
  // shortcut: 이미 받은 액세스 토큰은 만료(기본 1시간)까지 남는다. 막으려면 proxy에서 세션 존재를 매번 확인해야 한다
  await s.supabase.auth.signOut({ scope: 'global' })
  const { error } = await createAdminClient().auth.admin.deleteUser(s.uid)
  if (error) throw new Error(`deleteAccount: ${error.message}`)
  try {
    await removeAllUserFiles(s.uid)
  } catch (e) {
    console.error(`deleteAccount: 계정은 지웠지만 users/${s.uid}/ 사진이 남음`, e) // 운영자가 Storage에서 지운다
  }
  await removeFiles(soloGroupPaths, 'deleteAccount: 혼자인 모임 사진이 남음')
  return { ok: true }
}

/**
 * 탈퇴하면 DB 트리거(profiles_before_delete)가 다른 멤버가 없는 내 모임을 지운다. 그 모임의 커버와
 * (예전 멤버가 남긴 것까지) 글 사진 경로를 계정 삭제 전에 모은다(QA V6 F6). 넘겨받을 멤버가 있는 모임의 커버는 남긴다
 */
async function soloGroupFilePaths(uid: string): Promise<string[]> {
  const admin = createAdminClient()
  const { data: groups } = await admin.from('groups').select('id, cover_path').eq('leader_id', uid)
  const solo: { id: string; cover_path: string }[] = []
  for (const g of groups ?? []) {
    const { count } = await admin.from('group_members').select('user_id', { count: 'exact', head: true }).eq('group_id', g.id).neq('user_id', uid)
    if (!count) solo.push(g)
  }
  if (solo.length === 0) return []
  const { data: posts } = await admin.from('group_posts').select('photo_paths').in('group_id', solo.map((g) => g.id))
  return [...solo.map((g) => g.cover_path), ...(posts ?? []).flatMap((p) => p.photo_paths)]
}
