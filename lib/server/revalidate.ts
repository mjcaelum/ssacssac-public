import 'server-only'
// 여러 동작이 같이 쓰는 revalidatePath 묶음. 경로 집합과 순서는 옮기기 전과 같다(REFACTOR R-B-06).
// 한 곳에서만 쓰는 묶음(받았어요, 북마크, 활동 신청 등)은 그 동작 안에 둔다.
import { revalidatePath } from 'next/cache'

// ── 운영자 ──

/** 시즌·신청 명단·배송·서비스 설정: /admin 아래 전부 */
export function revalidateAdmin() {
  revalidatePath('/admin', 'layout')
}

/** A-CT-01·02 주차 콘텐츠(이번 주 돌봄·싹싹레터) */
export function revalidateSeasonWeeks() {
  revalidatePath('/admin/care')
  revalidatePath('/admin/guide')
  revalidatePath('/home')
  revalidatePath('/letter')
}

/** A-CT-02 0주·빈 주차 씨앗 박사 인사 */
export function revalidateLetterGreetings() {
  revalidatePath('/admin/guide')
  revalidatePath('/letter')
}

/** A-CT-04 홈 광고 배너 */
export function revalidateBanners() {
  revalidatePath('/admin/banners')
  revalidatePath('/home')
}

/** A-FD-01 게시물 숨기기·삭제 */
export function revalidateAdminFeed() {
  revalidatePath('/admin/feed')
  revalidatePath('/feed')
  revalidatePath('/home')
}

/** A-GR-01 소모임 숨기기·삭제 */
export function revalidateAdminGroups() {
  revalidatePath('/admin/groups')
  revalidatePath('/groups')
}

/** A-EV-01 환경활동 저장·삭제 */
export function revalidateAdminActivities() {
  revalidatePath('/admin/activities')
  revalidatePath('/activities')
}

/** A-EV-02 참여 확인(MY 환경활동 탭의 완료 표시도) */
export function revalidateParticipants(activityId: string) {
  revalidatePath(`/admin/activities/${activityId}/participants`)
  revalidatePath('/my')
}

// ── 사용자 ──

/** 식물 추가·수정·삭제·물 주기. id가 있으면 그 식물 상세도 */
export function revalidatePlant(id?: string) {
  revalidatePath('/home')
  revalidatePath('/manage')
  if (id) revalidatePath(`/plants/${id}`)
}

/** 새 기록: 목록(피드·홈·MY)과 연결된 식물 상세 */
export function revalidatePostLists(plantIds: (string | null)[]) {
  revalidatePath('/feed')
  revalidatePath('/home')
  revalidatePath('/my')
  for (const p of plantIds) if (p) revalidatePath(`/plants/${p}`)
}

/** 기록 수정·공개 범위·삭제: 목록 + 그 글 상세 + 연결된 식물 상세(예전·새 식물) */
export function revalidatePost(id: string, plantIds: (string | null)[]) {
  revalidatePath('/feed')
  revalidatePath('/home')
  revalidatePath('/my')
  revalidatePath(`/posts/${id}`)
  for (const p of plantIds) if (p) revalidatePath(`/plants/${p}`)
}

/** 소모임 목록·그 모임·홈(내 소모임) */
export function revalidateGroup(id: string) {
  revalidatePath('/groups')
  revalidatePath(`/groups/${id}`)
  revalidatePath('/home')
}
