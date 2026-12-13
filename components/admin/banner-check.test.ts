import { describe, expect, it } from "vitest";
import { bannerFieldErrors, bannerImageSizeError } from "./banner-check";

describe("bannerImageSizeError", () => {
  it("300px 미만, 비정사각형을 막고 정사각형(5% 이내)은 통과", () => {
    expect(bannerImageSizeError(268, 300)).toBe("가로·세로가 300px 이상이어야 해요 (지금 268×300)");
    expect(bannerImageSizeError(1200, 800)).toBe("정사각형 그림을 올려 주세요 (지금 1200×800)");
    expect(bannerImageSizeError(300, 300)).toBeNull();
    expect(bannerImageSizeError(1000, 950)).toBeNull();
    expect(bannerImageSizeError(1000, 940)).not.toBeNull();
  });
});

describe("bannerFieldErrors", () => {
  const ok = { imagePath: "admin/banners/a.jpg", smallText: "a", largeText: "b", linkUrl: "https://x.org", startsOn: "2026-11-01", endsOn: "2026-11-30", enabled: true };
  it("올바르면 비고, 틀린 칸은 모두 나온다", () => {
    expect(bannerFieldErrors(ok)).toEqual([]);
    expect(bannerFieldErrors({ ...ok, endsOn: "2026-10-01" }).map((e) => e.message)).toEqual(["기간: 종료일이 시작일보다 빨라요"]);
    const bad = bannerFieldErrors({ ...ok, imagePath: "", linkUrl: "ftp://x", largeText: "" });
    expect(bad.map((e) => e.field)).toEqual(["image", "large", "link"]);
  });
});
