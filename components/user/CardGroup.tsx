// Figma Card/Group (2482:34744): 소모임 탭 목록 한 장(M-C-01). 커버 사진 동그라미 60(mj 2026-11-29, 시안은 새싹 그림) + 이름·식물 칩 + 소개 한 줄 + 멤버 수.
// capacity가 없으면 "18"처럼 숫자만.
import Link from "next/link";
import { IconPerson } from "@/components/icons";
import { Tag } from "@/components/ui/Tag";
import { ChipPlant } from "@/components/user/ChipPlant";
import { CoverCircle } from "@/components/user/CoverCircle";
import type { CoverCrop } from "@/types/contracts";

// closed: 닫힌 모임이면 이름 옆 회색 "닫힘" 태그(mj 결정 D25·D28)
type Props = { href: string; name: string; coverUrl: string; coverCrop: CoverCrop | null; speciesName: string; intro: string; memberCount: number; capacity?: number | null; closed?: boolean };

export function CardGroup({ href, name, coverUrl, coverCrop, speciesName, intro, memberCount, capacity, closed = false }: Props) {
  return (
    <Link href={href} className="flex items-center gap-3.5 rounded-card bg-bg-default p-5">
      <CoverCircle src={coverUrl} crop={coverCrop} className="size-[60px]" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-title-3 text-text-primary">{name}</span>
          <ChipPlant name={speciesName} />
          {closed && <Tag tone="grey">닫힘</Tag>}
        </span>
        <span className="truncate text-caption-1-regular text-text-primary">{intro}</span>
        <span className="flex items-center gap-1 text-caption-1-regular text-text-tertiary">
          <IconPerson className="size-3.5" />
          {capacity ? `${memberCount}/${capacity}` : memberCount}
        </span>
      </span>
    </Link>
  );
}
