// 사진 경로 규칙(images 버킷)의 정본. 순수 함수.
// 폴더 이름을 바꾸면 DB Storage 정책·경로 check도 같이 바꿔야 한다(마이그레이션 필요).
// 사용자: users/{uid}/{USER_FOLDER}/{uuid}.jpg, 운영자: admin/{ADMIN_FOLDER}/{uuid}

/** createUploadUrl(kind) → 사용자 폴더 */
export const USER_FOLDER = { post: 'posts', plant: 'plants', avatar: 'avatar', 'group-cover': 'groups', 'group-post': 'group-posts' } as const
/** createUploadUrl(kind) → 운영자 폴더 */
export const ADMIN_FOLDER = { species: 'species', banner: 'banners', activity: 'activities' } as const

export type UserFolder = (typeof USER_FOLDER)[keyof typeof USER_FOLDER]

/** 운영자 사진 경로의 앞부분('admin/species/' 등). 입력 스키마의 startsWith 검사에 쓴다 */
export function adminPrefix(kind: keyof typeof ADMIN_FOLDER): string {
  return `admin/${ADMIN_FOLDER[kind]}/`
}

/** 사용자 사진 경로: users/{uid}/{폴더}/… 인가(남의 경로·다른 폴더 거부) */
export function isOwnPath(path: string, uid: string, folder: UserFolder): boolean {
  const parts = path.split('/')
  return parts.length === 4 && parts[0] === 'users' && parts[1] === uid && parts[2] === folder && parts[3].length > 0 && !path.includes('..')
}
