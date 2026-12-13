// 커버 사진 동그라미 영역(CoverCrop) 계산. x·y = 원본 폭·높이 대비 왼쪽 위, size = 짧은 변 대비 지름.
// DB는 least(x,y)+size ≤ 1까지만 보므로 긴 변 쪽 넘침은 여기(clampCrop)가 막는다.
import type { CoverCrop } from "@/types/contracts";

export type Dims = { w: number; h: number }; // 원본 사진 크기(naturalWidth/Height)
export type Corner = "nw" | "ne" | "sw" | "se";

const CROP_MIN = 0.1;
const CROP_DEFAULT = 0.8;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
// 소수 6자리로 내림: 1 - size 같은 뺄셈의 부동소수 오차로 DB check(≤ 1)를 넘지 않게
const floor6 = (v: number) => Math.floor(v * 1e6) / 1e6;
const side = (d: Dims) => Math.min(d.w, d.h);

/** 크기를 0.1~1로, 위치를 사진 안으로 넣는다 */
export function clampCrop(c: CoverCrop, d: Dims): CoverCrop {
  const size = clamp(c.size, CROP_MIN, 1);
  const s = side(d);
  return { x: floor6(clamp(c.x, 0, 1 - (size * s) / d.w)), y: floor6(clamp(c.y, 0, 1 - (size * s) / d.h)), size };
}

/** 정하지 않음(null) = 가운데, 짧은 변의 80% */
export function defaultCrop(d: Dims): CoverCrop {
  const s = side(d);
  return clampCrop({ x: (1 - (CROP_DEFAULT * s) / d.w) / 2, y: (1 - (CROP_DEFAULT * s) / d.h) / 2, size: CROP_DEFAULT }, d);
}

export const initialCrop = (c: CoverCrop | null, d: Dims) => (c ? clampCrop(c, d) : defaultCrop(d));

/** 끌어 옮기기. dx·dy = 사진 폭·높이 대비 움직인 양 */
export const moveCrop = (c: CoverCrop, dx: number, dy: number, d: Dims) => clampCrop({ x: c.x + dx, y: c.y + dy, size: c.size }, d);

/** 모서리 끌기. 맞은편 모서리를 고정하고 정사각형을 유지한다. dx·dy = 사진 폭·높이 대비 움직인 양 */
export function resizeCrop(c: CoverCrop, corner: Corner, dx: number, dy: number, d: Dims): CoverCrop {
  const s = side(d);
  const l = c.x * d.w;
  const t = c.y * d.h;
  const D = c.size * s;
  const sx = corner.endsWith("e") ? 1 : -1;
  const sy = corner.startsWith("s") ? 1 : -1;
  const ax = sx > 0 ? l : l + D; // 고정 모서리
  const ay = sy > 0 ? t : t + D;
  const room = Math.min(sx > 0 ? d.w - ax : ax, sy > 0 ? d.h - ay : ay, s);
  const next = clamp(D + (sx * dx * d.w + sy * dy * d.h) / 2, CROP_MIN * s, room);
  return clampCrop({ x: (sx > 0 ? ax : ax - next) / d.w, y: (sy > 0 ? ay : ay - next) / d.h, size: next / s }, d);
}

/** 가운데를 지키며 크기만 바꾼다(키보드 +/-) */
export function scaleCrop(c: CoverCrop, delta: number, d: Dims): CoverCrop {
  const s = side(d);
  const size = clamp(c.size + delta, CROP_MIN, 1);
  const cx = c.x * d.w + (c.size * s) / 2;
  const cy = c.y * d.h + (c.size * s) / 2;
  return clampCrop({ x: (cx - (size * s) / 2) / d.w, y: (cy - (size * s) / 2) / d.h, size }, d);
}

/** 동그라미(정사각형 틀) 안에 넣을 사진의 위치·크기(틀 대비 %) */
export function cropImageBox(c: CoverCrop, d: Dims) {
  const D = c.size * side(d);
  return { left: (-c.x * d.w * 100) / D, top: (-c.y * d.h * 100) / D, width: (d.w * 100) / D, height: (d.h * 100) / D };
}
