"use client";
// 식물 대표 사진(없으면 종류 기본 그림, 그것도 없거나 못 불러오면 그림 아이콘 자리). 크기·모서리·배경은 쓰는 곳에서.
import { useState, type ReactNode } from "react";
import { IconImage } from "@/components/icons";

export function PlantThumb({ src, className, iconClassName = "size-4", fallback }: { src: string | null; className: string; iconClassName?: string; fallback?: ReactNode }) {
  // 실패한 주소를 기억해 src가 바뀌면 다시 시도한다
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden ${className}`}>
      {src && src !== failed ? (
        // Storage 원격 사진이라 <img> (next/image remotePatterns 없이)
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          className="size-full object-cover"
          onError={() => setFailed(src)}
          // 서버 렌더 뒤 하이드레이션 전에 이미 실패한 사진은 onError가 오지 않는다
          ref={(el) => {
            if (el?.complete && el.naturalWidth === 0) setFailed(src);
          }}
        />
      ) : (
        (fallback ?? <IconImage className={`text-icon-subtle ${iconClassName}`} />)
      )}
    </span>
  );
}
