// 홈 싹싹레터 카드(피드백 반영 2733:42999): 흰 카드, "싹싹레터" Title 1 + N주차 태그 · "지난 레터 ›", 이번 주 문구(Body 1).
// 위쪽(제목·문구)이 싹싹레터(M-HM-05)를 그 주차로 연다(지난 주차는 그 화면의 주차 탭으로 넘긴다). 식물 상세의 싹싹레터 배너는 없어졌다(2026-12-09).
import Link from "next/link";
import { IconChevronRight } from "@/components/icons";
import { Tag } from "@/components/ui/Tag";
import { moreLinkClass } from "@/components/user/moreLink";
import type { LetterCard } from "@/types/contracts";

export function HomeLetterCard({ card }: { card: LetterCard }) {
  return (
    <section aria-label="싹싹레터" className="flex flex-col gap-3 rounded-card bg-bg-default p-5">
      <Link href={`/letter?week=${card.week}`} className="flex flex-col gap-3">
        <span className="flex items-center gap-2">
          <span className="text-title-1-mj text-text-primary">싹싹레터</span>
          <Tag tone="solid">{card.week}주차</Tag>
          <span className={`ml-auto ${moreLinkClass}`}>
            지난 레터
            <IconChevronRight className="size-3.5" />
          </span>
        </span>
        <span className="text-body-1-medium break-keep text-primitive-grey-800">{card.text}</span>
      </Link>
    </section>
  );
}
