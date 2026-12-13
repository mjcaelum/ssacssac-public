// docs/dev/02-contracts.md 0장 "공통" 그대로. 화면별 타입은 그 화면 작업 때 여기에 더한다(주인: backend-dev).
import { GROUP_BOARDS_CUSTOM_MAX, GROUPS_LED_MAX, MAX_PLANTS } from '../lib/domain/constants' // 상대 경로: vitest에 @ 별칭이 없다

export const ERROR_MESSAGES = {
  UNAUTHENTICATED: '다시 로그인해 주세요',
  FORBIDDEN: '권한이 없어요',
  NOT_FOUND: '찾을 수 없어요',
  INVALID_INPUT: '입력한 내용을 확인해 주세요',
  PHONE_LOCKED: '받은 뒤에는 번호를 바꿀 수 없어요',
  PHONE_TAKEN: '이 시즌 명단에 이미 있는 전화번호예요',
  APPLICATION_LINKED: '이미 신청 내역이 연결돼 있어요. 바꾸려면 문의해 주세요',
  APPLICATION_CHANGED: '연결 상태가 이미 바뀌었어요. 새로 고침해 주세요',
  ALREADY_WATERED_TODAY: '오늘은 이미 물을 줬어요',
  WATERING_DATE_TAKEN: '이미 기록한 날이에요',
  WATERING_DATE_FUTURE: '오늘 이후 날짜는 고를 수 없어요',
  NOT_LATEST_WATERING: '가장 최근 기록만 지울 수 있어요',
  NOT_DUE: '아직 물 줄 날이 아니에요',
  PLANT_LIMIT: `식물은 ${MAX_PLANTS}개까지 등록할 수 있어요`,
  PLANT_NAME_TAKEN: '이미 같은 이름의 식물이 있어요',
  NOT_SHIPPED: '아직 씨앗을 보내지 않았어요',
  NO_APPLICATION: '신청 내역이 없어요',
  NOT_SEED_APPLICANT: '이번 시즌 신청자만 켤 수 있어요',
  SEED_LOCKED: '씨앗의 숲 씨앗은 끌 수 없어요',
  NO_CARE_WEEK: '이번 주 돌봄이 없어요',
  CSV_INVALID: 'CSV 형식을 확인해 주세요',
  SEASON_OVERLAP: '다른 시즌과 기간이 겹쳐요',
  SEASON_NUMBER_TAKEN: '이미 있는 시즌 번호예요',
  UPLOAD_FAILED: '사진을 올리지 못했어요',
  // v1.6 소모임·환경활동·신고
  GROUP_LIMIT: `모임장인 모임은 ${GROUPS_LED_MAX}개까지 만들 수 있어요`,
  GROUP_FULL: '정원이 찼어요',
  SPECIES_REQUIRED: '이 식물을 먼저 내 식물에 추가해 주세요', // 화면은 종류 이름을 넣은 시트로 안내
  GROUP_CLOSED: '닫힌 모임이에요',
  GROUP_BANNED: '이 모임에는 다시 가입할 수 없어요',
  NOT_MEMBER: '모임에 가입하면 쓸 수 있어요',
  LEADER_ONLY: '모임장만 할 수 있어요',
  LEADER_CANNOT_LEAVE: '모임장은 모임을 넘기거나 닫아야 탈퇴할 수 있어요',
  CAPACITY_TOO_SMALL: '지금 멤버 수보다 작게 줄일 수 없어요',
  BOARD_LIMIT: `게시판은 ${GROUP_BOARDS_CUSTOM_MAX}개까지 만들 수 있어요`,
  BOARD_LOCKED: '전체와 공지는 바꿀 수 없어요',
  ACTIVITY_CLOSED: '모집이 끝난 활동이에요',
  ALREADY_REPORTED: '이미 신고했어요',
} as const

export type ErrorCode = keyof typeof ERROR_MESSAGES

// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- 계약의 Ok<T = {}> 그대로
export type Ok<T = {}> = { ok: true } & T
export type Fail = { ok: false; code: ErrorCode; message: string }
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export type Result<T = {}> = Ok<T> | Fail
export type Page<T> = { items: T[]; nextCursor: string | null } // nextCursor null = "모두 봤어요"

export type Location = 'indoor' | 'window' | 'veranda' | 'outdoor'
export type Stage = 'confirmed' | 'preparing' | 'shipped' | 'received'
export type Contact = { kind: 'phone' | 'email'; value: string; href: string } // tel: / mailto:
// 식물: week = 진행 중이면 지금 주차(상세만 표시), 게시물: week = 올린 날 주차
export type SeedTag = { seasonNumber: number; week: number | null; tone: 'active' | 'ended' }
export type UserChip = { id: string; nickname: string; avatarUrl: string | null }

export type PlantCard = {
  id: string
  nickname: string
  imageUrl: string | null // 대표 사진 또는 종류 기본 그림
  nextWateringDate: string
  isDue: boolean
  wateredToday: boolean
  daysGrown: number
  seedTag: SeedTag | null
}

export type PostThumb = {
  id: string
  photoUrl: string
  plantName: string
  author: UserChip
  cheerCount: number
  commentCount: number
  seedTag: SeedTag | null
  isPrivate: boolean
  bodyPreview: string // 앞 60자
}

/** 싹싹레터 카드(홈). 누르면 /letter?week={week} (v1.6) */
export type LetterCard = { seasonNumber: number; week: number; text: string }
/** v1.6: 확성기 배너 자리의 시즌 안내만(배송 배너가 없을 때) */
export type HomeSlot =
  | { kind: 'soon'; seasonNumber: number; startDate: string } // 곧 시작해요(누르지 않음)
  | { kind: 'ended'; seasonNumber: number } // 시즌이 끝났어요(누르지 않음)
  | { kind: 'apply'; seasonNumber: number; recruitEnd: string; applyUrl: string } // 신청 안내
  | { kind: 'nextSeason'; seasonNumber: number; recruitStart: string; recruitEnd: string; applyUrl: string }

export function fail(code: ErrorCode): Fail {
  return { ok: false, code, message: ERROR_MESSAGES[code] }
}

// ── M-LG-02 ──
export type ApplicationSummary = {
  name: string
  seasonNumber: number
  speciesName: string
  speciesImageUrl: string | null
  stage: Stage
  appliedAt: string
}

// ── M-HM-01·02·03 ──
export type DeliveryBanner = { stage: Exclude<Stage, 'received'>; isLate: boolean; contact: Contact | null }
export type AdBannerItem = { id: string; imageUrl: string; smallText: string; largeText: string; linkUrl: string }
export type HomeData = {
  hasUnreadNotifications: boolean
  delivery: DeliveryBanner | null
  myPlants: PlantCard[]
  emptyPlantsText: 'waiting' | 'register'
  slot: HomeSlot | null
  letterCard: LetterCard | null // 이번 시즌 씨앗 식물이 있고 시즌 active일 때
  popularPosts: PostThumb[] // "다른 싹싹이 구경하기"
  myGroups: GroupCard[] // 운영 중 모임, 최근 글 순 최대 3
  adBanners: AdBannerItem[]
  firstMission: FirstMissionState | null // 프로필을 못 읽으면 null
}

// ── 첫 미션 온보딩 (FM, 2026-12-08) ──
export type MissionId = 'registerPlant' | 'water' | 'firstRecord' | 'cheer'
/** 카드 노출 = !hidden. 축하 = 4개 모두 완료 && !celebrated. 축하 "좋아요" = celebrated+hidden, 설정 다시 보기 = hidden·collapsed false */
export interface FirstMissionState {
  welcomeSeen: boolean
  completed: Record<MissionId, boolean>
  hidden: boolean
  collapsed: boolean
  celebrated: boolean
}
/** setFirstMission 입력: completed는 서버 트리거만 바꾼다 */
export type FirstMissionPatch = Partial<Pick<FirstMissionState, 'welcomeSeen' | 'hidden' | 'collapsed' | 'celebrated'>>
export type DeliveryStatus = {
  seasonNumber: number
  speciesName: string
  speciesImageUrl: string | null
  stage: Stage
  appliedAt: string
  preparingAt: string | null
  shippedAt: string | null
  receivedAt: string | null
  isLate: boolean
  contact: Contact | null
}

// ── 운영자 A-SS·A-AP·A-DL·A-ST ──
/** upcoming = 아직 시작 전(모집 전 포함, 화면 "준비 중"), active = 시작일~8주차, ended = 끝남 */
export type SeasonListPhase = 'upcoming' | 'active' | 'ended'
export type SeasonListItem = {
  id: string
  number: number
  startDate: string
  endDate: string
  phase: SeasonListPhase
  applicantCount: number
  receivedCount: number
  speciesName: string // 시즌 대표 씨앗 종류 이름
}
export type SeasonInput = {
  number: number
  startDate: string
  speciesId: string
  recruitStart: string
  recruitEnd: string
  applyUrl: string
  contact: string | null
}
export type SeasonForm = {
  season: (SeasonInput & { id: string }) | null
  copySources: { id: string; number: number; careCount: number; guideCount: number }[]
  speciesOptions: { id: string; name: string }[] // 씨앗 종류 선택지(식물 정보 전체, 이름순)
}
export type ApplicantRow = {
  id: string
  name: string
  phoneMasked: string
  speciesName: string
  stage: Stage
  matched: boolean
  linkedUserId: string | null // 연결 풀기에 그대로 넘긴다(화면에 글자로 보이지 않음)
  appliedAt: string
}
export type ApplicantList = {
  rows: ApplicantRow[]
  total: number // 필터(q·matched) 적용 뒤 전체 수. 쪽 크기는 ADMIN_PAGE
  counts: { all: number; matched: number; unmatched: number } // 시즌 전체(필터 무관)
}
/** phone: 새로 추가할 때 필수, 수정(id 있음)일 때 비우면 그대로. 번호가 바뀌면 매칭을 풀고 다시 매칭한다 */
export type ApplicantInput = { id?: string; name: string; phone?: string; speciesId: string | null }
export type CsvImportResult = { inserted: number; updated: number; errors: { line: number; reason: string }[] }
export type DeliveryRow = {
  id: string
  name: string
  phoneMasked: string
  stage: Stage
  shippedAt: string | null // 서울 날짜 'YYYY-MM-DD'
  receivedAt: string | null // 서울 날짜 'YYYY-MM-DD'
  isLate: boolean
}
export type DeliveryList = { counts: Record<Stage | 'all', number>; rows: DeliveryRow[] }
export type ServiceSettings = {
  contact: string | null
  termsUrl: string | null
  privacyUrl: string | null
  applyUrl: string | null // 로그인 화면 "씨앗의 숲 신청하기". 비면 그 줄을 숨긴다
}

// ── M-MG-01~04 관리, M-HM-02 내 식물 ──
/** 창가·베란다·실외 식물의 기온 안내(05 Q7). limit = 넘어선 기준 기온 */
export type TempAlert = { kind: 'cold'; tmin: number; limit: number } | { kind: 'hot'; tmax: number; limit: number }
/** 종류 검색 시트 한 줄(searchSpecies). 시안: "실내 · 물 7~10일 · 18~27°C" */
export type SpeciesOption = {
  id: string
  name: string
  imageUrl: string | null
  waterIntervalDays: number
  tempMin: number | null
  tempMax: number | null
}
export type PlantInput = {
  nickname: string // 1~12
  speciesId: string | null
  customSpecies: string | null // 둘 중 하나
  location: Location // 기본 indoor
  waterIntervalDays: number | null // 직접 입력이면 필수. 목록 종류는 기본값 = 권장값
  photoPath: string | null // createUploadUrl('plant')로 올린 경로
  startedOn?: string // 수정에서만, 오늘 이전
  isSeedForest: boolean // 켜면 seed_season_id = 진행 중 시즌, 끄면 null
}
export type PlantFormInit = {
  plant: (PlantInput & { id: string; imageUrl: string | null }) | null // imageUrl = 대표 사진 또는 종류 기본 그림
  species: SpeciesOption | null // 수정: 지금 종류(목록 종류일 때). 권장 간격 안내 줄에 쓴다
  showSeedToggle: boolean // 진행 중 시즌 신청자(stage 무관)
  seasonNumber: number | null // 토글 설명 "시즌5" 태그. showSeedToggle일 때만 값
  canAdd: boolean
  joining: PlantJoining | null // /plants/new?group= 소모임 가입 중
}
/** M-MG-03 소모임 가입 중 */
export type PlantJoining = { groupId: string; groupName: string; speciesId: string; speciesName: string }
/**
 * 관리 홈 타일·오늘 물 주기 카드의 "N일마다"(HM8 피드백 반영).
 * lastWateredOn = 마지막으로 물 준 서울 날짜 YYYY-MM-DD, 기록이 없으면 null(오늘의 돌봄 CARE 2026-12-09, lib/domain/care.ts lastWateredLabel)
 * createdAt = 식물 등록 시각(ISO, 관리 홈 정렬의 마지막 기준. 화면이 서버와 같은 순서를 만들 때 씀, E3·E7 2026-12-09)
 * careDueOn = 오늘 물 주기 전 기준 물 줄 날 YYYY-MM-DD(오늘의 돌봄 카드 순서, lib/domain/care.ts careDueOn·careOrder, E3)
 */
export type ManagePlant = PlantCard & { intervalDays: number; lastWateredOn: string | null; createdAt: string; careDueOn: string }
export type ManageList = { plants: ManagePlant[]; canAdd: boolean }
export type Watering = {
  nextWateringDate: string
  isDue: boolean
  wateredToday: boolean
  intervalDays: number
  wateredDates: string[] // 물 준 날 전체(서울 날짜), 최신순. 가로 날짜 줄·달력 시트용
}
export type PlantDetail = {
  plant: {
    id: string
    nickname: string
    imageUrl: string | null
    hasCustomPhoto: boolean
    speciesName: string
    location: Location
    daysGrown: number
    seedTag: SeedTag | null
  }
  watering: Watering
  tempAlert: TempAlert | null
  needsRegion: boolean
  posts: (PostThumb & { date: string })[] // 최신 9개. date = 올린 날(서울)
  postCount: number // 이 식물로 올린 내 기록 전체 수
  hasPostPhotos: boolean
}
/** M-MG-04 이 식물의 기록 전체 */
export type PlantPost = PostThumb & { date: string }
export type PlantPosts = { plantName: string; posts: Page<PlantPost> }
export type PlantPostPhoto = { path: string; url: string; date: string } // date = 그 사진 게시물을 올린 날(서울)
export type PlantPhotoSource = { kind: 'upload'; path: string } | { kind: 'post'; path: string } | { kind: 'default' }
/** 씨앗 종류의 "키우는 환경"(싹싹레터 0주, A-CT-01·02 머리). 식물 정보 한 줄 그대로 */
export type SpeciesEnvironment = {
  speciesName: string
  imageUrl: string | null
  sunlight: string | null
  soil: string | null
  tempMin: number | null
  tempMax: number | null
  winterMin: number | null
  waterIntervalDays: number
}
export type GuideData = {
  seasonNumber: number
  currentWeek: number // 0 = 시작 전
  environment: SpeciesEnvironment
  weeks: { week: number; title: string; body: string; todos: string[] }[] // 1~8
}
/** 싹싹레터 씨앗 박사 인사(LETTER-GREET). 사용자 쪽은 늘 기본 문구까지 채운 값(lib/domain/letter.ts fillLetterGreetings) */
export type LetterGreetings = {
  env: string // 0주 "키우는 환경"
  weeks: string[] // 1~8주, 늘 8개(인덱스 0 = 1주)
  empty: string // 운영자 글(제목·내용·할 일)이 모두 빈 주차
}
/**
 * M-HM-05 싹싹레터 (예전 GuideData). greetings는 기본 문구까지 채워져 있어 화면은 고르기만 한다.
 * checks: 내 숙제 체크(LETTER-CHECK). 늘 8개(인덱스 0 = 1주), checks[w - 1]은 weeks[w - 1].todos와 길이가 같다.
 * 화면은 `checks[week - 1][i]`로 읽고 setLetterCheck(week, i, !checked)로 바꾼다. 0주(키우는 환경)는 숙제 없음
 */
export type LetterData = GuideData & { greetings: LetterGreetings; checks: boolean[][] }
export type UploadKind = 'post' | 'plant' | 'avatar' | 'species' | 'banner' | 'group-cover' | 'group-post' | 'activity'

// ── M-FD-01·02·05, M-MY-02 피드·게시물 ──
export type FeedSort = 'latest' | 'popular'
export type FeedQuery =
  | { filter: 'all'; sort: FeedSort; species: string | null }
  | { filter: 'popular'; species: string | null } // 최근 7일, cheer_count desc. 종류 필터 유지(리더 결정 2026-11-29)
  | { filter: 'season'; season: number; week: number; sort: FeedSort } // season = seasons.number. popular = 그 주차 글을 응원 많은 순(7일 제한 없음)
/**
 * seasonFilters = 시작한 시즌 전부(진행 중 + 끝남), 번호 큰 순. currentWeek = 지금 주차(최대 8), 끝난 시즌은 8 (mj 요청 2026-12-06).
 * viewerId = 나(첫 미션 응원 코치마크가 내 글을 건너뛰는 데 씀)
 */
export type FeedHeader = { seasonFilters: { seasonNumber: number; currentWeek: number }[]; viewerId: string }
export type UserFeed = {
  profile: UserChip & { participatingSeason: number | null }
  isBookmarked: boolean // 내가 이 사람을 북마크했는지(2026-11-26). 다음 쪽 응답에서는 무시해도 된다
  posts: Page<PostThumb>
}
/** M-MY-05 북마크한 이웃 한 줄 (2026-11-26) */
export type NeighborItem = UserChip & {
  participatingSeason: number | null // 진행 중 시즌 참여자면 시즌 번호 → "씨앗의 숲 5기 · "
  lastPostAt: string | null // 가장 최근 공개 글 시각(ISO). null → "아직 올린 글이 없어요"
}
export type PostComment = { id: string; author: UserChip; body: string; createdAt: string; isMine: boolean }
export type PostDetail = {
  id: string
  author: UserChip
  isMine: boolean
  plantName: string
  plantId: string | null // 내 글이고 식물이 남아 있을 때
  photoUrls: string[]
  body: string
  seedTag: SeedTag | null
  isPrivate: boolean
  cheerCount: number
  cheeredByMe: boolean
  createdAt: string
  edited: boolean
  hidden: boolean // 운영자가 숨긴 내 기록("운영자가 숨긴 기록이에요")
  comments: PostComment[] // 오래된 순
  viewer: UserChip // 보는 사람(나). 댓글을 바로 보여 줄 때 내 닉네임·사진
}
export type ComposePlant = { id: string; nickname: string; imageUrl: string | null; seedTag: SeedTag | null; daysGrown: number }
export type ComposeInit = { myPlants: ComposePlant[]; preselectedPlantId: string | null; bodyPlaceholder: string }
export type PostInput = {
  photoPaths: string[] // 1~4, createUploadUrl('post')로 올린 경로
  body: string // 0~500
  plant: { kind: 'mine'; plantId: string } | { kind: 'other'; speciesId: string | null; name: string }
  isPrivate: boolean
}
export type SuggestAddPlant = { speciesId: string | null; name: string }

// ── A-FD-01 피드 관리 ──
export type AdminPostRow = {
  id: string
  author: UserChip
  photoUrl: string
  body: string
  isPrivate: boolean
  createdAt: string
  cheerCount: number
  commentCount: number
  seedTag: SeedTag | null // 시안 "5기 · 3주차"
  hiddenAt: string | null // v1.6 운영자가 숨긴 시각. 회색 "숨김" 배지
  reportCount: number // v1.6 "신고 N건"
}
export type AdminCommentRow = { id: string; postId: string; author: UserChip; body: string; createdAt: string }

// ── A-CT-03 식물 정보 ──
export type SpeciesSource = 'public' | 'admin' // 시안 배지 "공공" / "직접"
export type SpeciesFilter = 'all' | 'seed' | 'admin' // 탭: 전체 / 씨앗의 숲 씨앗 / 직접 추가
export type SpeciesInput = {
  id?: string
  name: string // 1~20
  imagePath: string | null // createUploadUrl('species')로 올린 경로
  sunlight: string | null
  waterIntervalDays: number // 1~60
  soil: string | null
  tempMin: number | null
  tempMax: number | null
  winterMin: number | null
}
export type SpeciesRow = Required<Omit<SpeciesInput, 'id'>> & {
  id: string
  imageUrl: string | null
  source: SpeciesSource
  seedSeasonNumbers: number[] // 이 종류를 대표 씨앗으로 쓴 시즌 번호(내림차순). 비어 있지 않으면 "씨앗의 숲" 배지, "5기 씨앗"
}
export type SpeciesList = { rows: SpeciesRow[]; total: number }

// ── M-MY-01·03, M-FD-03, M-HM-06, M-ST-01, M-HM-02 돌봄 (M4) ──
/** M-MY-01 getMyPage: UserFeed와 같은 모양. posts는 나만 보기 포함(isPrivate). bookmarkCount = 내가 북마크한 이웃 수(2026-11-26) */
export type MyPage = Omit<UserFeed, 'isBookmarked'> & { bookmarkCount: number }
/** M-MY-03 getPostForEdit. photoUrls = input.photoPaths 순서대로 화면에 그릴 URL. 식물이 삭제된 글은 plant = { other, speciesId: null, name: 글의 식물 이름 } */
export type PostEdit = { input: PostInput; photoUrls: string[]; myPlants: ComposePlant[] }
/** M-FD-03 searchPosts: total = 검색 결과 전체 수(시안 "게시물 12개") */
export type SearchResult = Page<PostThumb> & { total: number }
export type NotificationItem = {
  id: string
  type: 'comment' | 'cheer' | 'delivery' | 'group_comment' | 'group_cheer' | 'group_leader' | 'group_closed'
  actor: UserChip | null // comment·cheer·group_*
  postId: string | null
  groupId: string | null // group_* (v1.6)
  groupPostId: string | null // group_comment·group_cheer
  commentPreview: string | null // comment·group_comment: 댓글 앞 60자
  stage: Stage | null // delivery
  read: boolean
  at: string
}
export type RegionOption = { code: string; label: string } // label "서울 마포구"
export type SettingsData = {
  nickname: string
  kakaoConnected: true
  region: RegionOption | null
  contact: Contact | null
  termsUrl: string | null
  privacyUrl: string | null
  version: string
  push: { water: boolean; delivery: boolean } // 앱 푸시 받기(앱에서만 화면에 보임)
  applicantStatus: ApplicantStatus // 계정 묶음 "씨앗의 숲 신청" 줄
}
/** M-MY-01 환경활동 탭 한 줄 */
export type MyActivity = {
  activity: { id: string; title: string; imageUrl: string | null; startsOn: string | null }
  status: 'review' | 'done'
}

// ── A-CT-01·02·04 (M4) ──
export type SeasonWeekRow = {
  week: number
  startsOn: string // 시안 A-CT-01 기간 "11.16 ~ 11.22"
  endsOn: string
  careText: string | null
  writeHint: string | null
  guideTitle: string | null
  guideBody: string | null
  guideTodos: string[]
  greeting: string | null // 이 주차 씨앗 박사 인사 원본. null = 기본 문구(SeasonWeeks.greetingDefaults.weeks[week - 1])
}
/**
 * getSeasonWeeks: 머리 "5기 · 맨드라미", 0주 "키우는 환경" 탭(species), 1~8주 행.
 * greetings = 시즌 행에 저장된 0주·빈 주차 인사 원본(null = 기본 문구), greetingDefaults = 기본 문구 10개(입력칸 placeholder용)
 */
export type SeasonWeeks = {
  seasonNumber: number
  species: SpeciesEnvironment
  weeks: SeasonWeekRow[]
  greetings: { env: string | null; empty: string | null }
  greetingDefaults: LetterGreetings
}
export type CareWeekInput = { careText: string | null; writeHint: string | null }
/** greeting: 그 주차 인사(LETTER_GREETING_MAX자, 한 줄, 비우면 null = 기본 문구). 빼면(undefined) 저장된 값을 그대로 둔다 */
export type GuideWeekInput = { title: string | null; body: string | null; todos: string[]; greeting?: string | null }
/** saveLetterGreetings: 0주(env)·빈 주차(empty) 인사. 둘 다 LETTER_GREETING_MAX자, 한 줄, 비우면 null = 기본 문구 */
export type LetterGreetingsInput = { env: string | null; empty: string | null }
/** 시안 A-CT-04 "노출 중" / "예정". ended = 기간 지남, off = 노출 토글 꺼짐 */
export type BannerStatus = 'live' | 'scheduled' | 'ended' | 'off'
export type BannerInput = {
  id?: string
  imagePath: string // createUploadUrl('banner')로 올린 admin/banners/ 경로
  smallText: string // 1~20
  largeText: string // 1~40
  linkUrl: string // http(s)
  startsOn: string
  endsOn: string
  enabled: boolean // 시안 "기간 안에 홈에 보여 주기"
}
export type BannerRow = Required<Omit<BannerInput, 'id'>> & { id: string; imageUrl: string; sortOrder: number; status: BannerStatus }

// ── M-LG-04 신청 정보 입력 (2026-11-25) ──
// linked = 진행 중 시즌 신청이 이 계정에 연결됨, pending = 입력값만 저장됨, none = 입력값 없음
export type ApplicantStatus = 'linked' | 'pending' | 'none'
export type ApplicantInfo = {
  status: ApplicantStatus
  input: { name: string; phoneDisplay: string } | null // 저장된 입력값(pending·linked), phoneDisplay = formatPhone
  linked: { seasonNumber: number; name: string; phoneDisplay: string } | null // linked일 때 명단의 값
  contact: Contact | null
}
export type ApplicantInfoInput = { name: string; phone: string; agreed: true } // phone은 입력 그대로
export type ApplicantMatch =
  | { match: 'FOUND' }
  | { match: 'NOT_FOUND' | 'ALREADY_LINKED'; name: string; phoneDisplay: string; contact: Contact | null }

// ── v1.6 소모임 · 환경활동 · 신고 (02-contracts 6-1) ──
/** 커버 사진 안 동그라미 영역. x·y = 원본 폭·높이 대비 왼쪽 위(0~1), size = 짧은 변 대비 지름(0.1~1). null이면 가운데 80% */
export type CoverCrop = { x: number; y: number; size: number }
export type GroupCard = {
  // M-C-01 Card/Group, 홈 List/My Group
  id: string
  name: string
  intro: string
  coverUrl: string
  coverCrop: CoverCrop | null // 동그라미에 보일 부분(화면이 CSS로 잘라 보여 준다)
  speciesName: string
  memberCount: number
  capacity: number
  newPostCount: number // 홈 "새 글 N": 내 last_seen_at 뒤 다른 사람 글 수, 멤버 아니면 0
  closed: boolean // 닫힌 모임(7일 뒤 지워짐). 내 소모임 목록에만 나온다(mj 결정 D25)
  subline: string | null // 고른 활동 "토요 텃밭 나눔장터 · 11월 30일". 최근 글 소식은 아직 없음(null)
}
export type ActivityCard = {
  // Banner/Activity, M-C-03 한 줄
  id: string
  title: string
  imageUrl: string | null
  startsOn: string | null
  timeLabel: string | null
  place: string | null
  applyUrl: string
  appliedCount: number
  capacity: number | null // M-C-03 "18/20", null이면 숫자만
  appliedByMe: boolean
  goingInGroup: { count: number; avatars: UserChip[] } | null // 모임 화면에서만
  isOpen: boolean // 모집 중(진행 중 탭)
}
export type GroupBoard = {
  id: string
  name: string
  kind: 'notice' | 'custom'
  isGreeting: boolean // 모임을 만들 때 생긴 가입인사 게시판(이름을 바꿔도 유지)
  postCount: number // 이 게시판 글 수(관리 "글 N개")
}
export type GroupRole = 'leader' | 'member'
export type GroupDetail = {
  id: string
  name: string
  intro: string
  coverUrl: string
  coverPath: string // 정보 수정에서 그대로 다시 넘기는 Storage 경로
  coverCrop: CoverCrop | null
  species: { id: string; name: string; imageUrl: string | null } // imageUrl = 종류 기본 그림("내 식물에 없음" 시트)
  memberCount: number
  capacity: number
  daysTogether: number // 함께한 날 D+N(만든 날 D+0)
  status: 'open' | 'closed'
  closesAt: string | null // 닫힌 모임이 지워지는 시각(ISO) = closed_at + 7일
  me: { role: GroupRole | null; hasSpecies: boolean; banned: boolean }
  boards: GroupBoard[] // 순서대로. 공지 포함(읽기용)
  activity: ActivityCard | null // 고른 활동이 진행 중일 때만
}
export type GroupPostCard = {
  id: string
  author: UserChip
  boardName: string | null // 게시판을 지운 글은 null("전체"에만 있음)
  isNotice: boolean
  body: string
  photoUrls: string[]
  cheerCount: number
  commentCount: number
  cheeredByMe: boolean
  createdAt: string
  edited: boolean
  isMine: boolean
}
export type GroupComment = PostComment // 피드 댓글과 같은 모양
export type GroupPostDetail = GroupPostCard & {
  groupId: string
  comments: GroupComment[] // 오래된 순
  viewer: UserChip
  canComment: boolean // 열린 모임의 멤버
  canDelete: boolean // 내 글이거나 내가 모임장
  viewerRole: GroupRole | null // 보는 사람의 역할(모임장이면 남의 댓글도 지울 수 있음)
}
export type GroupComposeInit = {
  groupName: string
  boards: GroupBoard[] // 공지는 모임장에게만
  selectedBoardId: string
  post: { body: string; photoPaths: string[]; photoUrls: string[] } | null
}
export type GroupInfo = { group: GroupDetail; leader: UserChip; postCount: number; daysTogether: number; createdOn: string }
export type GroupManage = {
  group: GroupDetail
  boardCount: number // 직접 만든 게시판 수(0~4)
  selectedActivity: ActivityCard | null // 고른 활동(모집이 끝났어도, isOpen으로 구분). 운영자가 지웠거나 내렸으면 null
}
export type GroupMemberRow = { user: UserChip; role: GroupRole; joinedAt: string }
export type GroupUpdateInput = { name: string; intro: string; coverPath: string; coverCrop: CoverCrop | null; capacity: number }
export type GroupCreateInput = GroupUpdateInput & { speciesId: string }
export type GroupPostInput = { boardId: string; body: string; photoPaths: string[] }
export type ReportTargetType = 'group' | 'group_post' | 'post'
export type ReportReason = 'ad' | 'abuse' | 'obscene' | 'privacy' | 'off_topic' | 'etc'

// ── v1.6 운영자 A-GR-01 · A-EV-01 · A-EV-02 ──
export type AdminGroupRow = {
  id: string
  name: string
  speciesName: string
  intro: string
  leader: UserChip
  memberCount: number
  capacity: number
  hiddenAt: string | null
  reportCount: number // 모임 신고 + 그 모임 글 신고
  closesAt: string | null // 닫힌 모임이 지워지는 시각
}
export type ActivityInput = {
  id?: string
  title: string // 1~30
  intro: string // 0~300
  imagePath: string | null // createUploadUrl('activity')로 올린 admin/activities/ 경로
  startsOn: string | null // 상시 활동이면 null
  timeLabel: string | null // "오전 10시", 20자
  place: string | null // 30자
  applyUrl: string // https만
  recruitStart: string
  recruitEnd: string | null // null = 상시 모집
  capacity?: number | null // "정원(선택)", 비우면 null
  visible: boolean
}
export type ActivityAdminRow = {
  id: string
  title: string
  imageUrl: string | null
  startsOn: string | null
  recruitStart: string // "예정" 배지(오늘 < 모집 시작)
  recruitEnd: string | null
  visible: boolean
  appliedCount: number
  confirmedCount: number
  groupCount: number // 지금 이 활동을 보여 주는 모임 수
}
export type ActivityForm = Required<ActivityInput> & { imageUrl: string | null }
export type ParticipantFilter = 'all' | 'pending' | 'confirmed'
export type ParticipantRow = {
  user: UserChip
  phone: string | null // formatPhone. M-LG-04에서 넣은 사람만
  groupName: string | null
  appliedAt: string | null // "신청했어요"를 누른 시각. CSV로 확인만 된 사람은 null
  confirmedAt: string | null
  confirmMethod: 'csv' | 'onsite' | 'manual' | null // CSV 업로드 / 현장·개별 확인
}
export type ParticipantList = Page<ParticipantRow> & {
  activity: { id: string; title: string }
  counts: Record<ParticipantFilter, number> & { applied: number } // all = 명단 전체(CSV로만 확인된 사람 포함), applied = "신청했어요"를 누른 사람
}
export type ParticipantCsvResult = { matched: number; unmatched: { row: number; phone: string }[] }

// M-LG-01 "씨앗의 숲이 뭔가요?" 팝업(2026-12-11): 가장 최근 시즌(기수가 가장 큰 시즌)과 그 신청 안내 링크
export type CampaignIntro = { seasonNumber: number; url: string }
