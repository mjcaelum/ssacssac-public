'use server'
import { fail, type Result, type UploadKind } from '@/types/contracts'
import { uploadKindSchema } from '@/lib/domain/schemas'
import { ADMIN_FOLDER, USER_FOLDER } from '@/lib/domain/storage-paths'
import { isAdmin, userSession } from '../session'
import { BUCKET } from '../storage'

/**
 * 사진 서명 업로드 URL(images 버킷). 경로는 서버가 정한다(폴더 이름은 lib/domain/storage-paths.ts):
 * users/{uid}/{posts|plants|avatar|groups|group-posts}/{uuid}.jpg, 운영자는 admin/{species|banners|activities}/{uuid}.
 * Storage insert 정책(경로 첫 조각 = 본인 uid / 운영자)을 서명할 때 다시 확인하고, 형식(JPEG·PNG·WebP)과 크기(5MB)는 버킷 설정이 막는다.
 */
export async function createUploadUrl(kind: UploadKind): Promise<Result<{ path: string; signedUrl: string }>> {
  const parsed = uploadKindSchema.safeParse(kind)
  if (!parsed.success) return fail('INVALID_INPUT')
  const s = await userSession()
  if (!s) return fail('UNAUTHENTICATED')
  const { supabase, uid } = s

  const k = parsed.data
  let path: string
  if (k === 'species' || k === 'banner' || k === 'activity') {
    if (!(await isAdmin(supabase))) return fail('FORBIDDEN')
    path = `admin/${ADMIN_FOLDER[k]}/${crypto.randomUUID()}`
  } else {
    path = `users/${uid}/${USER_FOLDER[k]}/${crypto.randomUUID()}.jpg`
  }
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path)
  if (error || !data) return fail('UPLOAD_FAILED')
  return { ok: true, path: data.path, signedUrl: data.signedUrl }
}
