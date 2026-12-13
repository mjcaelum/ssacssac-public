"use client";
// 모임 커버 사진의 동그라미(Card/Group 60, List/My Group 48). 커버 사진 설정에서 맞춘 영역(coverCrop)만 보인다. 파일을 따로 만들지 않고 CSS로 자른다.
// null(기본: 가운데, 짧은 변 80%) = object-cover + 1.25배라 비율 없이 바로 그린다.
// 값이 있으면 긴 변 쪽 위치에 사진 비율이 필요해 로드된 img의 naturalWidth/Height를 읽고, 그 전에는 숨겨 둔다(엉뚱한 부분이 보였다가 튀지 않게).
import { useState } from "react";
import type { CoverCrop } from "@/types/contracts";
import { clampCrop, cropImageBox, type Dims } from "./coverCrop";

export function CoverCircle({ src, crop, className }: { src: string; crop: CoverCrop | null; className: string }) {
  const [dims, setDims] = useState<Dims | null>(null);
  const read = (img: HTMLImageElement | null) => {
    if (img?.naturalWidth && (img.naturalWidth !== dims?.w || img.naturalHeight !== dims?.h)) setDims({ w: img.naturalWidth, h: img.naturalHeight });
  };
  const box = crop && dims && cropImageBox(clampCrop(crop, dims), dims);
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-full bg-bg-brand-weak ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- Storage 원격 사진 */}
      <img
        // 캐시된 사진은 hydrate 전에 load가 끝나 onLoad를 놓치므로 ref에서도 읽는다
        ref={crop ? read : undefined}
        onLoad={crop ? (e) => read(e.currentTarget) : undefined}
        src={src}
        alt=""
        className={crop ? `absolute max-w-none ${box ? "" : "invisible"}` : "size-full scale-125 object-cover"}
        style={box ? { left: `${box.left}%`, top: `${box.top}%`, width: `${box.width}%`, height: `${box.height}%` } : undefined}
      />
    </span>
  );
}
