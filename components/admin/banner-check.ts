// A-CT-04 배너 화면 검사(순수 함수). 서버에 보내기 전에 틀린 칸을 알려 준다.
import { BANNER_IMAGE_MIN_SIDE, BANNER_LARGE_MAX, BANNER_SMALL_MAX } from "../../lib/domain/constants";
import { bannerInputSchema } from "../../lib/domain/schemas";

const MAX_RATIO_GAP = 0.05;

/** 리사이즈 전 원본 크기. 어긋나면 화면에 보일 문구, 괜찮으면 null */
export function bannerImageSizeError(w: number, h: number): string | null {
  if (w < BANNER_IMAGE_MIN_SIDE || h < BANNER_IMAGE_MIN_SIDE) return `가로·세로가 ${BANNER_IMAGE_MIN_SIDE}px 이상이어야 해요 (지금 ${w}×${h})`;
  if (Math.abs(w - h) / Math.max(w, h) > MAX_RATIO_GAP) return `정사각형 그림을 올려 주세요 (지금 ${w}×${h})`;
  return null;
}

export type BannerField = "image" | "small" | "large" | "link" | "start" | "end";
export type BannerFieldError = { field: BannerField; message: string };

const FIELD: Record<string, BannerField> = { imagePath: "image", smallText: "small", largeText: "large", linkUrl: "link", startsOn: "start", endsOn: "end" };

/** 서버 saveBanner와 같은 스키마(bannerInputSchema, lib/domain/schemas.ts)를 그대로 돌려 틀린 칸마다 한 줄씩 만든다 */
export function bannerFieldErrors(input: unknown): BannerFieldError[] {
  const parsed = bannerInputSchema.safeParse(input);
  if (parsed.success) return [];
  const out: BannerFieldError[] = [];
  for (const issue of parsed.error.issues) {
    const field = FIELD[String(issue.path[0])];
    if (!field || out.some((e) => e.field === field)) continue;
    const empty = issue.code === "too_small";
    const message =
      field === "image" ? "그림: 그림을 올려 주세요"
      : field === "small" ? (empty ? "작은 문구: 입력해 주세요" : `작은 문구: ${BANNER_SMALL_MAX}자까지 쓸 수 있어요`)
      : field === "large" ? (empty ? "큰 문구: 입력해 주세요" : `큰 문구: ${BANNER_LARGE_MAX}자까지 쓸 수 있어요`)
      : field === "link" ? "링크: http:// 또는 https://로 시작해야 해요"
      : field === "start" ? "기간: 시작일을 골라 주세요"
      : issue.code === "custom" ? "기간: 종료일이 시작일보다 빨라요"
      : "기간: 종료일을 골라 주세요";
    out.push({ field, message });
  }
  return out;
}
