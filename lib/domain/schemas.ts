// 입력 검증. 화면과 서버가 같은 스키마를 쓴다(02-contracts 0장).
import { z } from 'zod'
import type { FeedSort, Location, ParticipantFilter, ReportReason, ReportTargetType, UploadKind } from '../../types/contracts'
import {
  APPLICANT_NAME_MAX,
  BANNER_LARGE_MAX,
  BANNER_SMALL_MAX,
  BOARD_NAME_MAX,
  BOARD_NAME_MIN,
  CARE_TEXT_MAX,
  GROUP_CAPACITY_MAX,
  GROUP_CAPACITY_MIN,
  GROUP_INTRO_MAX,
  GROUP_NAME_MAX,
  GROUP_NAME_MIN,
  GROUP_POST_BODY_MAX,
  GROUP_POST_PHOTOS_MAX,
  GUIDE_BODY_MAX,
  GUIDE_TITLE_MAX,
  GUIDE_TODO_MAX,
  GUIDE_TODOS_MAX,
  LETTER_GREETING_MAX,
  PROFILE_NICKNAME_MAX,
  PROFILE_NICKNAME_MIN,
  WRITE_HINT_MAX,
  COMMENT_MAX,
  PLANT_NICKNAME_MAX,
  POST_BODY_MAX,
  POST_PHOTOS_MAX,
  SEASON_WEEKS,
  SPECIES_NAME_MAX,
  SPECIES_QUERY_MAX,
  WATER_INTERVAL_MAX,
  WATER_INTERVAL_MIN,
  ACTIVITY_TITLE_MAX,
  ACTIVITY_INTRO_MAX,
  ACTIVITY_TIME_MAX,
  ACTIVITY_PLACE_MAX,
} from './constants'
import { STAGES } from './delivery'
import { isValidPhone, normalizePhone } from './phone'
import { adminPrefix } from './storage-paths'

const date = z.iso.date()

/** 빈 글자 → null. max가 없으면 길이 제한 없음 */
const blankToNull = (max?: number) => {
  const s = z.string().trim()
  return (max === undefined ? s : s.max(max)).transform((v) => v || null).nullable()
}
const optionalText = blankToNull()
/** http(s) 주소, 빈 글자 → null */
const optionalHttpUrl = z.url({ protocol: /^https?$/ }).nullable().or(z.literal('').transform(() => null))

/** 글자 수는 DB char_length처럼 코드포인트로 센다(이모지 1개 = 1자) */
const codepoints = (min: number, max: number) =>
  z
    .string()
    .trim()
    .refine((s) => [...s].length >= min && [...s].length <= max)

/** uuid 하나. 실패했을 때 돌려줄 코드(NOT_FOUND·INVALID_INPUT·notFound())는 부르는 곳이 정한다 */
export const uuidSchema = z.uuid()
export const isUuid = (v: unknown): v is string => uuidSchema.safeParse(v).success

export const adminSignInSchema = z.object({ email: z.email(), password: z.string().min(1) })

export const seasonInputSchema = z
  .object({
    number: z.number().int().positive(),
    startDate: date,
    speciesId: z.uuid(),
    recruitStart: date,
    recruitEnd: date,
    applyUrl: z.url({ protocol: /^https?$/ }),
    contact: optionalText,
  })
  .refine((s) => s.recruitStart <= s.recruitEnd, { path: ['recruitEnd'], message: '모집 끝나는 날이 시작일보다 빨라요' })
  // 모집 시작이 시즌 시작보다 늦으면 그 사이에 "진행 중 시즌"이 없어 매칭·배송 배너가 멈춘다(QA M1 F9)
  .refine((s) => s.recruitStart <= s.startDate, { path: ['recruitStart'], message: '모집 시작일은 시즌 시작일보다 늦을 수 없어요' })

/** 추가할 때 phone 필수, 수정(id 있음)일 때 phone이 없거나 비면 그대로 둔다 */
export const applicantInputSchema = z
  .object({
    id: z.uuid().optional(),
    name: z.string().trim().min(1).max(APPLICANT_NAME_MAX),
    phone: z
      .string()
      .trim()
      .transform((v) => (v ? normalizePhone(v) : undefined))
      .refine((v) => v === undefined || isValidPhone(v), { message: '전화번호 형식이 아니에요' })
      .optional(),
    speciesId: z.uuid().nullable(),
  })
  .refine((a) => a.id || a.phone, { path: ['phone'], message: '전화번호를 입력해 주세요' })

/** M-LG-04 신청 정보 입력. name은 앞뒤 공백만 빼고 그대로, phone은 숫자만, 동의 필수 */
export const applicantInfoSchema = z.object({
  name: z.string().trim().min(1).max(APPLICANT_NAME_MAX),
  phone: z
    .string()
    .transform(normalizePhone)
    .refine(isValidPhone, { message: '전화번호 형식이 아니에요' }),
  agreed: z.literal(true),
})

export const stageSchema = z.enum(STAGES)

export const serviceSettingsSchema = z.object({
  contact: optionalText,
  termsUrl: optionalHttpUrl,
  privacyUrl: optionalHttpUrl,
  applyUrl: optionalHttpUrl,
})

/** setFirstMission: 화면이 바꿀 수 있는 네 값만. completed는 DB 트리거만 쓴다(모르는 키는 거절) */
export const firstMissionPatchSchema = z
  .strictObject({
    welcomeSeen: z.boolean(),
    hidden: z.boolean(),
    collapsed: z.boolean(),
    celebrated: z.boolean(),
  })
  .partial()
  .refine((p) => Object.keys(p).length > 0)

// ── M2 관리 ──
export const dateSchema = date
const name20 = blankToNull(SPECIES_NAME_MAX)
const intervalDays = z.number().int().min(WATER_INTERVAL_MIN).max(WATER_INTERVAL_MAX)

export const plantInputSchema = z
  .object({
    nickname: z.string().trim().min(1).max(PLANT_NICKNAME_MAX),
    speciesId: z.uuid().nullable(),
    customSpecies: name20,
    location: z.enum(['indoor', 'window', 'veranda', 'outdoor'] as const satisfies readonly Location[]),
    waterIntervalDays: intervalDays.nullable(),
    photoPath: z.string().min(1).nullable(),
    startedOn: date.optional(),
    isSeedForest: z.boolean(),
  })
  .refine((p) => (p.speciesId === null) !== (p.customSpecies === null), { path: ['speciesId'], message: '종류를 골라 주세요' })
  .refine((p) => p.speciesId !== null || p.waterIntervalDays !== null, {
    path: ['waterIntervalDays'],
    message: '물 주기를 정해 주세요',
  })

const temp = z.number().min(-50).max(60).nullable()
export const speciesInputSchema = z
  .object({
    id: z.uuid().optional(),
    name: z.string().trim().min(1).max(SPECIES_NAME_MAX),
    imagePath: z.string().startsWith(adminPrefix('species')).nullable(),
    sunlight: optionalText,
    waterIntervalDays: intervalDays,
    soil: optionalText,
    tempMin: temp,
    tempMax: temp,
    winterMin: temp,
  })
  .refine((s) => s.tempMin === null || s.tempMax === null || s.tempMin <= s.tempMax, {
    path: ['tempMax'],
    message: '적정 기온 범위를 확인해 주세요',
  })

export const uploadKindSchema = z.enum(['post', 'plant', 'avatar', 'species', 'banner', 'group-cover', 'group-post', 'activity'] as const satisfies readonly UploadKind[])

// ── M3 피드 ──
/** M-MY-02 PostInput. 사진 1~4장(05 Q9), 글 0~500자, 식물 연결 필수 */
export const postInputSchema = z.object({
  photoPaths: z
    .array(z.string().min(1))
    .min(1)
    .max(POST_PHOTOS_MAX)
    .refine((a) => new Set(a).size === a.length, { message: '같은 사진이 두 번 들어 있어요' }),
  body: z.string().max(POST_BODY_MAX),
  plant: z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('mine'), plantId: z.uuid() }),
    z.object({ kind: z.literal('other'), speciesId: z.uuid().nullable(), name: z.string().trim().min(1).max(SPECIES_NAME_MAX) }),
  ]),
  isPrivate: z.boolean(),
})

/** 댓글 1~200자(앞뒤 공백 제거 뒤) */
export const commentBodySchema = z.string().trim().min(1).max(COMMENT_MAX)

// ── M4 ──
/** M-ST-01 닉네임 2~12자(앞뒤 공백 제거 뒤). DB char_length처럼 코드포인트로 센다(이모지 1개 = 1자) */
export const nicknameSchema = codepoints(PROFILE_NICKNAME_MIN, PROFILE_NICKNAME_MAX)

export const weekSchema = z.number().int().min(1).max(SEASON_WEEKS)

/** A-CT-01 이번 주 돌봄. 비우면 null(배너 문구가 비면 그 주 배너를 숨긴다) */
export const careWeekSchema = z.object({ careText: blankToNull(CARE_TEXT_MAX), writeHint: blankToNull(WRITE_HINT_MAX) })

/** 싹싹레터 씨앗 박사 인사 한 줄(LETTER-GREET). 앞뒤 공백을 지우고, 비면 null(= 기본 문구), 줄바꿈은 거절. DB check와 같다 */
export const letterGreetingSchema = z
  .string()
  .trim()
  .max(LETTER_GREETING_MAX)
  .refine((v) => !/[\r\n]/.test(v), { message: '인사는 한 줄로 써 주세요' })
  .transform((v) => v || null)
  .nullable()

/** A-CT-02 주차별 팁. 할 일은 빈 줄을 빼고 최대 3줄 */
export const guideWeekSchema = z.object({
  title: blankToNull(GUIDE_TITLE_MAX),
  body: blankToNull(GUIDE_BODY_MAX),
  todos: z
    .array(z.string().trim().max(GUIDE_TODO_MAX))
    .transform((a) => a.filter(Boolean))
    .pipe(z.array(z.string()).max(GUIDE_TODOS_MAX)),
  greeting: letterGreetingSchema.optional(), // 빼면 저장된 인사를 그대로 둔다
})

/** M-HM-05 숙제 체크(LETTER-CHECK). week 1~8, itemIndex 0~(GUIDE_TODOS_MAX-1). 그 주 할 일 개수 안인지는 letterCheckInRange로 따로 본다 */
export const letterCheckSchema = z.object({
  week: weekSchema,
  itemIndex: z.number().int().min(0).max(GUIDE_TODOS_MAX - 1),
  checked: z.boolean(),
})

/** A-CT-02 0주(env)·빈 주차(empty) 인사 */
export const letterGreetingsSchema = z.object({ env: letterGreetingSchema, empty: letterGreetingSchema })

/** A-CT-04 광고 배너. 이미지는 createUploadUrl('banner')로 올린 admin/banners/ 경로만, 링크는 http(s)만 */
export const bannerInputSchema = z
  .object({
    id: z.uuid().optional(),
    imagePath: z
      .string()
      .startsWith(adminPrefix('banner'))
      .refine((p) => !p.includes('..'), { message: '이미지 경로가 올바르지 않아요' }),
    smallText: z.string().trim().min(1).max(BANNER_SMALL_MAX),
    largeText: z.string().trim().min(1).max(BANNER_LARGE_MAX),
    linkUrl: z.url({ protocol: /^https?$/ }),
    startsOn: date,
    endsOn: date,
    enabled: z.boolean(),
  })
  .refine((b) => b.startsOn <= b.endsOn, { path: ['endsOn'], message: '끝나는 날이 시작일보다 빨라요' })

const feedSort = z.enum(['latest', 'popular'] as const satisfies readonly FeedSort[])
/** M-FD-01 FeedQuery */
export const feedQuerySchema = z.discriminatedUnion('filter', [
  z.object({ filter: z.literal('all'), sort: feedSort, species: z.string().trim().min(1).max(SPECIES_QUERY_MAX).nullable() }),
  z.object({ filter: z.literal('popular'), species: z.string().trim().min(1).max(SPECIES_QUERY_MAX).nullable().default(null) }),
  z.object({ filter: z.literal('season'), season: z.number().int().min(1), week: z.number().int().min(1).max(SEASON_WEEKS), sort: feedSort }),
])

/** M-FD-05·M-MY-05 setBookmark(userId, on). 자기 자신인지는 서버가 세션과 비교한다 */
export const bookmarkSchema = z.object({ userId: z.uuid(), on: z.boolean() })

// ── v1.6 소모임 (02-contracts 6-1) ──
/**
 * 커버 동그라미 영역. DB check(groups_cover_crop_check)와 같은 범위: 사진 비율을 몰라 긴 변 쪽 넘침은 못 보고,
 * 비율과 무관하게 참인 min(x, y) + size ≤ 1까지만 본다
 */
export const coverCropSchema = z
  .object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1), size: z.number().min(0.1).max(1) })
  .refine((c) => Math.min(c.x, c.y) + c.size <= 1)

/** M-C-06 정보 수정. 커버는 createUploadUrl('group-cover')로 올린 경로(주인 검사는 DB groups_guard) */
export const groupUpdateSchema = z.object({
  name: codepoints(GROUP_NAME_MIN, GROUP_NAME_MAX),
  intro: codepoints(1, GROUP_INTRO_MAX),
  coverPath: z.string().min(1),
  coverCrop: coverCropSchema.nullable(),
  capacity: z.number().int().min(GROUP_CAPACITY_MIN).max(GROUP_CAPACITY_MAX),
})
/** M-C-05 모임 만들기 */
export const groupCreateSchema = groupUpdateSchema.extend({ speciesId: z.uuid() })

/** M-C-04 모임 글. 글 1~500자, 사진 0~4장 */
export const groupPostInputSchema = z.object({
  boardId: z.uuid(),
  body: codepoints(1, GROUP_POST_BODY_MAX),
  photoPaths: z
    .array(z.string().min(1))
    .max(GROUP_POST_PHOTOS_MAX)
    .refine((a) => new Set(a).size === a.length),
})

export const boardNameSchema = codepoints(BOARD_NAME_MIN, BOARD_NAME_MAX)

export const reportSchema = z
  .object({
    target: z.object({ type: z.enum(['group', 'group_post', 'post'] as const satisfies readonly ReportTargetType[]), id: z.uuid() }),
    reason: z.enum(['ad', 'abuse', 'obscene', 'privacy', 'off_topic', 'etc'] as const satisfies readonly ReportReason[]),
  })
  // 피드 기록에는 "모임 주제와 맞지 않아요"가 없다(ReportSheet도 같은 규칙으로 목록에서 뺀다)
  .refine((r) => !(r.target.type === 'post' && r.reason === 'off_topic'))

/** A-EV-01 환경활동. 신청 링크는 https만, 모집 끝은 시작 이후(비우면 상시) */
export const activityInputSchema = z
  .object({
    id: z.uuid().optional(),
    title: codepoints(1, ACTIVITY_TITLE_MAX),
    intro: z.string().trim().max(ACTIVITY_INTRO_MAX),
    imagePath: z
      .string()
      .startsWith(adminPrefix('activity'))
      .refine((p) => !p.includes('..'))
      .nullable(),
    startsOn: date.nullable(),
    timeLabel: blankToNull(ACTIVITY_TIME_MAX),
    place: blankToNull(ACTIVITY_PLACE_MAX),
    applyUrl: z.url({ protocol: /^https$/ }),
    recruitStart: date,
    recruitEnd: date.nullable(),
    capacity: z.number().int().positive().nullable().optional(),
    visible: z.boolean(),
  })
  .refine((a) => a.recruitEnd === null || a.recruitStart <= a.recruitEnd, { path: ['recruitEnd'], message: '모집 끝나는 날이 시작일보다 빨라요' })

export const participantFilterSchema = z.enum(['all', 'pending', 'confirmed'] as const satisfies readonly ParticipantFilter[])
