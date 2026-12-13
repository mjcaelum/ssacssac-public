// Figma List/My Group (2482:34525): 홈 "내 소모임" 한 줄. 커버 사진 동그라미 48(mj 2026-11-29, 시안은 새싹 그림) + 이름·식물 칩 + 아래 줄(활동·최근 소식) + "새 글 N".
import Link from "next/link";
import { Tag } from "@/components/ui/Tag";
import { ChipPlant } from "@/components/user/ChipPlant";
import { CoverCircle } from "@/components/user/CoverCircle";
import type { CoverCrop } from "@/types/contracts";

// closed: 닫힌 모임이면 이름 옆 회색 "닫힘" 태그(mj 결정 D25·D28)
type Props = { href: string; name: string; coverUrl: string; coverCrop: CoverCrop | null; speciesName: string; subline: string | null; newPostCount: number; closed?: boolean };

export function ListMyGroup({ href, name, coverUrl, coverCrop, speciesName, subline, newPostCount, closed = false }: Props) {
  return (
    <Link href={href} className="flex items-center gap-3 py-2">
      <CoverCircle src={coverUrl} crop={coverCrop} className="size-12" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-body-1-bold text-text-primary">{name}</span>
          <ChipPlant name={speciesName} />
          {closed && <Tag tone="grey">닫힘</Tag>}
        </span>
        {subline && <span className="truncate text-caption-1-regular text-text-tertiary">{subline}</span>}
      </span>
      {newPostCount > 0 && (
        <span className="shrink-0 rounded-full bg-bg-brand px-2 lift-py-0.5 text-caption-2-bold text-text-on-brand">새 글 {newPostCount}</span>
      )}
    </Link>
  );
}
