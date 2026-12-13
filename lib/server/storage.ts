import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'
import { isOwnPath, USER_FOLDER, type UserFolder } from '@/lib/domain/storage-paths'

// 사진 버킷. 이름을 바꾸면 DB Storage 정책(init_schema)·버킷 설정(m2_plants)과 scripts/의 시드도 같이(마이그레이션 필요)
export const BUCKET = 'images'
// group-posts: 모임 글 사진(탈퇴하면 글이 cascade로 지워지므로 파일도 지운다). 모임 커버(groups/)는 넘겨받은 모임장이 쓰므로 남긴다
const USER_FOLDERS = [USER_FOLDER.post, USER_FOLDER.plant, USER_FOLDER.avatar, USER_FOLDER['group-post']] as const

/** service role로 파일 지우기. 빈 목록이면 부르지 않는다. 실패하면 `${where}: 메시지`로 로그만 남긴다(파일이 남아도 글·식물·모임 변경은 이미 끝났다) */
export async function removeFiles(paths: string[], where: string): Promise<void> {
  if (paths.length === 0) return
  const { error } = await createAdminClient().storage.from(BUCKET).remove(paths)
  if (error) console.error(`${where}: ${error.message}`)
}

/**
 * 본인 사진 파일 지우기. Storage 삭제 API는 objects select 정책도 필요한데 images 버킷은 목록 조회를 막으려고
 * select 정책을 두지 않았다(init_schema). 그래서 사용자 세션으로는 지워지지 않아 service role로 지운다.
 * 경로가 users/{uid}/{folder}/{파일} 꼴일 때만 지운다(세션 uid로 확인한 경로만 넘긴다).
 */
export async function removeOwnFiles(uid: string, folder: UserFolder, paths: (string | null)[]) {
  await removeFiles(
    paths.filter((p): p is string => !!p && isOwnPath(p, uid, folder)),
    'removeOwnFiles',
  )
}

/** 탈퇴: users/{uid}/ 아래 posts·plants·avatar·group-posts 폴더의 파일을 모두 지운다. 실패하면 throw(deleteAccount는 계정을 지운 뒤 부르고 로그만 남긴다) */
export async function removeAllUserFiles(uid: string): Promise<number> {
  const storage = createAdminClient().storage.from(BUCKET)
  let removed = 0
  for (const folder of USER_FOLDERS) {
    const prefix = `users/${uid}/${folder}`
    for (;;) {
      // 지운 만큼 목록이 줄어드므로 늘 첫 쪽을 다시 읽는다
      const { data, error } = await storage.list(prefix, { limit: 1000 })
      if (error) throw new Error(`list ${folder}: ${error.message}`)
      const files = (data ?? []).filter((f) => f.id !== null).map((f) => `${prefix}/${f.name}`)
      if (files.length === 0) break
      const { data: gone, error: rmError } = await storage.remove(files)
      if (rmError || !gone?.length) throw new Error(`remove ${folder}: ${rmError?.message ?? 'nothing removed'}`)
      removed += files.length
    }
  }
  return removed
}
