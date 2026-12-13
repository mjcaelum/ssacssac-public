// 실제 화면("use client" 파일)과 그 loading.tsx(서버)가 같이 쓰는 크기. client 파일에서 내보내면 서버에서 문자열로 못 가져와 여기 둔다.
export const plantPhotoH = "h-[200px]"; // 식물 상세 사진(PlantPhoto ↔ plants/[id]/loading)
export const wateringDaySize = "size-[34px]"; // 물 주기 날짜 칸(WateringCard ↔ plants/[id]/loading)
export const activityThumbSize = "size-[52px]"; // 환경활동 썸네일(ActivityList ↔ activities/loading)
