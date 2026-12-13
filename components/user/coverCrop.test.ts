import { describe, expect, it } from "vitest";
import { clampCrop, cropImageBox, defaultCrop, initialCrop, moveCrop, resizeCrop, scaleCrop, type Dims } from "./coverCrop";

const wide: Dims = { w: 2000, h: 1000 }; // 가로 사진, 짧은 변 = 높이
const tall: Dims = { w: 1000, h: 2000 };
const close = (a: number, b: number) => expect(a).toBeCloseTo(b, 3);
// DB check와 긴 변 쪽까지 포함한 "사진 안" 조건
const inside = (c: { x: number; y: number; size: number }, d: Dims) => {
  const s = Math.min(d.w, d.h);
  expect(c.size).toBeGreaterThanOrEqual(0.1);
  expect(c.size).toBeLessThanOrEqual(1);
  expect(c.x).toBeGreaterThanOrEqual(0);
  expect(c.y).toBeGreaterThanOrEqual(0);
  expect(c.x * d.w + c.size * s).toBeLessThanOrEqual(d.w + 1e-9);
  expect(c.y * d.h + c.size * s).toBeLessThanOrEqual(d.h + 1e-9);
  expect(Math.min(c.x, c.y) + c.size).toBeLessThanOrEqual(1);
};

describe("defaultCrop", () => {
  it("가운데, 짧은 변의 80%", () => {
    const c = defaultCrop(wide);
    close(c.size, 0.8);
    close(c.x, 0.3); // (2000 - 800) / 2 / 2000
    close(c.y, 0.1);
    expect(initialCrop(null, wide)).toEqual(c);
  });
});

describe("clampCrop", () => {
  it("긴 변 쪽 넘침을 막는다(DB가 못 보는 경우)", () => {
    // 세로 사진에서 y 0.6 + 지름 1000px(=높이의 0.5) → 넘침. DB check(least(x,y)+size ≤ 1)는 x=0이라 통과한다
    const c = clampCrop({ x: 0, y: 0.6, size: 1 }, tall);
    close(c.y, 0.5);
    inside(c, tall);
  });
  it("크기는 0.1~1", () => {
    expect(clampCrop({ x: 0, y: 0, size: 0.01 }, wide).size).toBe(0.1);
    expect(clampCrop({ x: 0, y: 0, size: 3 }, wide).size).toBe(1);
  });
  it("짧은 변을 다 쓰면 x+size가 1을 넘지 않는다(부동소수 오차)", () => {
    const sq = { w: 1000, h: 1000 };
    const c = clampCrop({ x: 1, y: 1, size: 0.7 }, sq);
    expect(c.x + c.size).toBeLessThanOrEqual(1);
    inside(c, sq);
  });
});

describe("moveCrop", () => {
  it("움직인 만큼 옮기고 사진 밖으로는 못 나간다", () => {
    const c = moveCrop(defaultCrop(wide), 0.1, 0, wide);
    close(c.x, 0.4);
    const far = moveCrop(c, 5, -5, wide);
    close(far.x, 0.6); // 1 - 800/2000
    close(far.y, 0);
    inside(far, wide);
  });
});

describe("resizeCrop", () => {
  it("se를 끌면 왼쪽 위가 고정되고 정사각형으로 커진다", () => {
    const c0 = { x: 0.1, y: 0.1, size: 0.5 };
    const c = resizeCrop(c0, "se", 0.05, 0.1, wide); // +100px, +100px → 지름 +100px
    close(c.x, 0.1);
    close(c.y, 0.1);
    close(c.size, 0.6);
  });
  it("nw를 끌면 오른쪽 아래가 고정된다", () => {
    const c0 = { x: 0.4, y: 0.4, size: 0.5 }; // 오른쪽 아래 = (1300, 900)
    const c = resizeCrop(c0, "nw", -0.05, -0.1, wide);
    close(c.size, 0.6);
    close(c.x * 2000 + 600, 1300);
    close(c.y * 1000 + 600, 900);
  });
  it("남은 자리보다 커지지 않고 0.1보다 작아지지 않는다", () => {
    const big = resizeCrop({ x: 0.1, y: 0.1, size: 0.5 }, "se", 1, 1, wide);
    close(big.size, 0.9); // 아래 남은 900px
    inside(big, wide);
    const small = resizeCrop({ x: 0.1, y: 0.1, size: 0.5 }, "ne", -1, 1, wide);
    expect(small.size).toBe(0.1);
    inside(small, wide);
  });
  it("세로 사진 긴 변 쪽에서도 사진 안", () => {
    const c = resizeCrop({ x: 0, y: 0.7, size: 0.5 }, "sw", -1, 1, tall);
    inside(c, tall);
  });
});

describe("scaleCrop", () => {
  it("가운데를 지키며 크기를 바꾸고 사진 안으로 넣는다", () => {
    const c = scaleCrop(defaultCrop(wide), -0.2, wide);
    close(c.size, 0.6);
    close(c.x * 2000 + 300, 1000);
    const max = scaleCrop({ x: 0.5, y: 0, size: 0.5 }, 1, wide);
    expect(max.size).toBe(1);
    inside(max, wide);
  });
});

describe("cropImageBox", () => {
  it("영역이 틀을 꽉 채우게 사진을 키우고 옮긴다", () => {
    const b = cropImageBox({ x: 0.25, y: 0, size: 1 }, wide); // 지름 1000px, 왼쪽 500px부터
    close(b.width, 200);
    close(b.height, 100);
    close(b.left, -50);
    close(b.top, 0);
  });
  it("기본값은 object-cover + 1.25배와 같다", () => {
    const b = cropImageBox(defaultCrop(tall), tall); // 지름 800px
    close(b.width, 125);
    close(b.height, 250);
    close(b.left, -12.5);
    close(b.top + b.height / 2, 50); // 세로 가운데
  });
});
