// Figma Card/Plant Hero (2482:34941): 식물 상세 맨 위 카드. 사진 200(+ 카메라 배지) · 별명과 태그 · 오른쪽 "둔 곳 · D+N".
// 사진 자리는 쓰는 곳이 넘긴다(식물 상세는 대표 사진 바꾸기 시트가 붙은 PlantPhoto).
import type { ReactNode } from "react";

type Props = { photo: ReactNode; nickname: string; tag?: ReactNode; meta: string };

export function CardPlantHero({ photo, nickname, tag, meta }: Props) {
  return (
    <section className="overflow-hidden rounded-card bg-bg-default">
      {photo}
      <div className="flex items-center gap-2 p-5">
        <h1 className="min-w-0 truncate text-title-2 text-text-primary">{nickname}</h1>
        {tag}
        <span className="ml-auto shrink-0 text-label-regular text-text-tertiary">{meta}</span>
      </div>
    </section>
  );
}
