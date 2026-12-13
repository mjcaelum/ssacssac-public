// 씨앗 박사 그림 설정 한 곳(DOCTOR, mj 결정 2026-12-09). 그림 = 시안 포즈 시트 2793:45098에서 자른 투명 PNG.
// 어느 상황에 어떤 그림을 쓸지 바꾸려면 아래 SEED_DOCTOR_SITUATIONS의 오른쪽 포즈 이름만 고친다(화면 코드는 상황 이름만 넘긴다).
// 새 그림을 더하려면 public/assets/illustration/에 넣고 SEED_DOCTOR_POSES에 원본 픽셀 크기와 함께 한 줄 더한다(크기가 틀리면 비율이 틀어진다).
import { careToday, type CarePlant } from "@/lib/domain/care";

export const SEED_DOCTOR_POSES = {
  default: { src: "/assets/illustration/seed-doctor.png", width: 407, height: 563 }, // 기본 포즈
  happy: { src: "/assets/illustration/seed-doctor-happy.png", width: 625, height: 611 }, // 플라스크 들고 손 흔듦
  thinking: { src: "/assets/illustration/seed-doctor-thinking.png", width: 521, height: 617 }, // 전구, 턱에 손
  thumbsup: { src: "/assets/illustration/seed-doctor-thumbsup.png", width: 506, height: 615 }, // 엄지척
  checking: { src: "/assets/illustration/seed-doctor-checking.png", width: 477, height: 613 }, // 클립보드·청진기
  surprised: { src: "/assets/illustration/seed-doctor-surprised.png", width: 426, height: 612 }, // 놀람, 땀방울
  sleepy: { src: "/assets/illustration/seed-doctor-sleepy.png", width: 419, height: 625 }, // 커피 들고 졸림
} as const;

export type SeedDoctorPose = keyof typeof SEED_DOCTOR_POSES;

export const SEED_DOCTOR_SITUATIONS = {
  missionWelcome: "happy", // 첫 미션 환영 패널
  missionCard: "happy", // 첫 미션 카드 말풍선
  coachmark: "thinking", // 코치마크 1~4
  missionDone: "thumbsup", // 완료 안내 1~4
  missionCelebrate: "thumbsup", // 첫 미션 축하 패널
  careAllDone: "thumbsup", // 관리 홈: 오늘 대상이 있고 모두 줌
  careOverdue: "surprised", // 관리 홈: 물 줄 날이 지난 식물이 남음
  careDue: "checking", // 관리 홈: 오늘 물 줄 식물이 남음(지난 것은 없음)
  careNone: "sleepy", // 관리 홈: 오늘 대상 없음
  letterStamp: "thumbsup", // 싹싹레터 "참 잘했어요" 도장 옆
  letterGreeting: "default", // 싹싹레터 인사(지금 화면에는 인사 옆 박사가 없음)
  empty: "sleepy", // 빈 화면
  error: "surprised", // 오류·찾을 수 없음 화면
  login: "happy", // 첫 화면·카카오 로그인(M-LG-01) 동그라미 안
} as const satisfies Record<string, SeedDoctorPose>;

export type SeedDoctorSituation = keyof typeof SEED_DOCTOR_SITUATIONS;

export const poseOf = (situation: SeedDoctorSituation) => SEED_DOCTOR_POSES[SEED_DOCTOR_SITUATIONS[situation]];

/** 여러 상황의 포즈가 같은 자리에서 바뀔 때 쓸 고정 폭: 그 상황들 포즈 중 가장 넓은 비율 × 높이 */
export function seedDoctorBoxWidth(situations: readonly SeedDoctorSituation[], height: number): number {
  return Math.ceil(Math.max(...situations.map((s) => poseOf(s).width / poseOf(s).height)) * height);
}

/** 관리 홈 "오늘의 돌봄" 박사 상황. plants = 낙관적 반영한 관리 홈 식물 전체, today = 서울 날짜 */
export const CARE_SITUATIONS = ["careAllDone", "careOverdue", "careDue", "careNone"] as const;
export function careSituation(plants: CarePlant[], today: string): (typeof CARE_SITUATIONS)[number] {
  const targets = careToday(plants);
  if (targets.length === 0) return "careNone";
  const left = targets.filter((p) => p.isDue && !p.wateredToday);
  if (left.length === 0) return "careAllDone";
  return left.some((p) => p.nextWateringDate < today) ? "careOverdue" : "careDue";
}
