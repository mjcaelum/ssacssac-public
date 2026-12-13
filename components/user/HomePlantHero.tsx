"use client";
// 홈 내 식물 (피드백 반영 v1.8: 1개 2733:42982 · 여러 개 2733:43043 · 키우기 전 2733:42931). 큰 초록 카드를 가로로 넘기고 아래 점 표시.
// 카드: 별명 + 시즌 태그 / D+N(Display 2) / 물 줄 날 문구 / 동그란 사진(1개 90, 여러 개 78) / 기록하기.
// "물 줬어요"는 시안 세 장 모두 "오늘 물 줘야 해요!" 상태에서도 빠져 있어 홈에서 뺐다. 물 주기는 관리 탭 "오늘 물 줄 식물"과 식물 상세에서.
// notice(배송·시즌 소식 줄)는 빈 상태 흰 카드 맨 아래(2738:44022), 식물이 있으면 첫 카드 맨 아래(시안에 없음, mj 결정 2026-12-08).
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { IconChevronRight } from "@/components/icons";
import { buttonClass } from "@/components/ui/Button";
import { IndicatorDots } from "@/components/ui/IndicatorDots";
import { Tag } from "@/components/ui/Tag";
import { moreLinkClass } from "@/components/user/moreLink";
import { PlantThumb } from "@/components/user/PlantThumb";
import { SeedDoctor } from "@/components/user/SeedDoctor";
import { dueLabel, seasonTagTone } from "@/components/user/plantText";
import { seasonTag } from "@/components/user/postText";
import type { HomeData, PlantCard } from "@/types/contracts";

const EMPTY_TEXT = {
  waiting: "씨앗을 받으면 물 주기 일정이 시작돼요.",
  register: "키우는 식물을 등록해 보세요.",
} as const;

function HeroCard({ plant, today, notice }: { plant: PlantCard; today: string; notice?: ReactNode }) {
  const status = plant.wateredToday
    ? "오늘 물 줬어요!"
    : plant.isDue
      ? "오늘 물 줘야 해요!"
      : `${dueLabel(plant.nextWateringDate, today)} 물 주면 돼요`;
  return (
    <li className="group flex w-[calc(375px-60px)] max-w-[calc(100vw-60px)] shrink-0 snap-start flex-col gap-4 rounded-card bg-bg-hero p-5 text-text-on-brand only:w-full only:max-w-none">
      <Link href={`/plants/${plant.id}`} className="flex items-center gap-3">
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-title-3">{plant.nickname}</span>
            {plant.seedTag && <Tag tone={seasonTagTone(plant.seedTag)}>{seasonTag(plant.seedTag.seasonNumber)}</Tag>}
          </span>
          <span className="text-display-2 opacity-85">D+{plant.daysGrown}</span>
          <span className="text-body-1-medium" aria-live="polite">
            {status}
          </span>
        </span>
        <PlantThumb
          src={plant.imageUrl}
          className="size-[78px] shrink-0 rounded-full border-2 border-text-on-brand bg-bg-default group-only:size-[90px]"
          iconClassName="size-6"
        />
      </Link>
      <Link
        href={`/posts/new?plant=${plant.id}`}
        data-coach="firstRecord"
        className="flex h-12 items-center justify-center lift-h rounded-lg bg-bg-default text-body-1-bold text-text-brand"
      >
        기록하기
      </Link>
      {notice}
    </li>
  );
}

export function HomePlantHero({
  plants,
  emptyText,
  today,
  notice,
}: {
  plants: PlantCard[];
  emptyText: HomeData["emptyPlantsText"];
  today: string;
  notice?: ReactNode;
}) {
  const [active, setActive] = useState(0);

  if (plants.length === 0) {
    return (
      <section aria-label="내 식물" className="flex flex-col gap-4 rounded-card bg-bg-default p-5">
        <div className="flex items-center">
          <h2 className="flex-1 text-title-1-mj text-text-primary">내 식물</h2>
          <Link href="/manage" className={moreLinkClass}>
            관리
            <IconChevronRight className="size-3.5" />
          </Link>
        </div>
        <p className="-mt-0.5 text-body-1-regular text-text-secondary">{EMPTY_TEXT[emptyText]}</p>
        <SeedDoctor situation="empty" height={122} alt="" loading="eager" className="mx-auto my-4" />
        <Link href="/plants/new" data-coach="registerPlant" className={`flex ${buttonClass("primary", "l")}`}>
          식물 등록하기
        </Link>
        {notice}
      </section>
    );
  }

  const single = plants.length === 1;
  return (
    <section aria-label="내 식물" className="flex flex-col gap-3">
      <ul
        onScroll={(e) => {
          const el = e.currentTarget;
          const first = el.firstElementChild as HTMLElement | null;
          if (first) setActive(Math.round(el.scrollLeft / (first.offsetWidth + 12)));
        }}
        className="-mx-gutter-card flex snap-x snap-mandatory scroll-px-gutter-card gap-3 overflow-x-auto px-gutter-card [scrollbar-width:none]"
      >
        {plants.map((plant, i) => (
          <HeroCard key={plant.id} plant={plant} today={today} notice={i === 0 ? notice : undefined} />
        ))}
      </ul>
      {!single && <IndicatorDots count={plants.length} index={active} className="gap-1.5" activeClass="bg-primitive-green-500" />}
    </section>
  );
}
