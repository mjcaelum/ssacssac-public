"use client";
// 홈 ⑤ 광고 배너 (Figma Banner/Campaign 2066:10251): 연한 라임 바탕, 작은 문구(초록) · 큰 문구, 오른쪽 64px 그림(운영자가 올린 이미지).
// 여러 개면 가로로 넘기고(scroll-snap) 아래 점으로 위치를 보인다. 링크는 새 탭. 배너가 없으면 홈에서 섹션을 그리지 않는다.
import { useState } from "react";
import { IndicatorDots } from "@/components/ui/IndicatorDots";
import type { AdBannerItem } from "@/types/contracts";

// 배너 카드 한 장(표시만, 훅 없음). 캐러셀은 링크로 감싸 쓰고, 운영자 미리보기는 그대로 쓴다.
export function AdBannerCard({ smallText, largeText, imageUrl }: Pick<AdBannerItem, "smallText" | "largeText" | "imageUrl">) {
  return (
    <div className="flex items-center gap-3 rounded-card bg-bg-accent-weak p-[18px]">
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-caption-1-medium text-text-brand">{smallText}</span>
        {/* whitespace-pre-line: 운영자가 큰 문구에 Enter로 넣은 줄바꿈을 그대로 보인다 */}
        <span className="line-clamp-2 text-body-1-bold break-keep whitespace-pre-line text-text-primary">{largeText}</span>
      </span>
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- Storage 원격 이미지
        <img src={imageUrl} alt="" className="size-16 shrink-0 rounded-md object-cover" />
      ) : (
        <span className="size-16 shrink-0 rounded-md bg-bg-placeholder" /> // 운영자 미리보기에서 그림을 올리기 전
      )}
    </div>
  );
}

export function AdBannerCarousel({ banners }: { banners: AdBannerItem[] }) {
  const [index, setIndex] = useState(0);
  const many = banners.length > 1;
  return (
    <section aria-label="캠페인 소식" aria-roledescription="carousel" className="flex flex-col gap-2">
      <div
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain [scrollbar-width:none]"
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / (el.clientWidth + 12)));
        }}
      >
        {banners.map((b, i) => (
          <a
            key={b.id}
            href={b.linkUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={many ? `${i + 1}/${banners.length}: ${b.smallText} ${b.largeText}` : undefined}
            className="w-full shrink-0 snap-center"
          >
            <AdBannerCard smallText={b.smallText} largeText={b.largeText} imageUrl={b.imageUrl} />
          </a>
        ))}
      </div>
      {many && <IndicatorDots count={banners.length} index={index} />}
    </section>
  );
}
