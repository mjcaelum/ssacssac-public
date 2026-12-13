// 관리 홈 내 식물 타일(피드백 반영 M-MG-01 2733:43111).
// PlantTile = Card/Plant Tile(2730:22190): 사진(높이 180) + 왼쪽 위 물 주기 배지(오늘이면 초록) / 별명·시즌 태그 / "D+N · N일마다". 누르면 식물 상세.
// 오늘의 돌봄 카드(Card/Today Care)는 TodayCare.tsx. NameRow(별명 + 시즌 태그)를 같이 쓴다.
import Link from "next/link";
import { IconCamera, IconDrop } from "@/components/icons";
import { Tag } from "@/components/ui/Tag";
import { PlantThumb } from "@/components/user/PlantThumb";
import { dueLabel, seasonTagTone } from "@/components/user/plantText";
import { seasonTag } from "@/components/user/postText";
import type { ManagePlant } from "@/types/contracts";

export function NameRow({ plant, nameClass }: { plant: ManagePlant; nameClass: string }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <span className={`truncate text-text-primary ${nameClass}`}>{plant.nickname}</span>
      {plant.seedTag && <Tag tone={seasonTagTone(plant.seedTag)}>{seasonTag(plant.seedTag.seasonNumber)}</Tag>}
    </span>
  );
}

export function PlantTile({ plant, today }: { plant: ManagePlant; today: string }) {
  const due = plant.isDue && !plant.wateredToday;
  return (
    <li className="min-w-0">
      <Link href={`/plants/${plant.id}`} className="flex flex-col overflow-hidden rounded-card bg-bg-default">
        <span className="relative">
          <PlantThumb
            src={plant.imageUrl}
            className="h-[180px] w-full bg-bg-placeholder"
            fallback={
              <span className="flex flex-col items-center gap-1 text-text-tertiary">
                <IconCamera className="size-6 text-icon-subtle" />
                <span className="text-caption-1-medium">대표 사진 추가</span>
              </span>
            }
          />
          <span
            className={`absolute top-2.5 left-2.5 flex items-center gap-1 rounded-full lift-py-[5px] pr-2.5 pl-2 text-caption-1-bold ${due ? "bg-bg-brand text-text-on-brand" : "bg-bg-default text-text-primary"}`}
          >
            <IconDrop className={`size-3.5 ${due ? "" : "text-icon-brand"}`} />
            {dueLabel(plant.nextWateringDate, today)}
          </span>
        </span>
        <span className="flex flex-col gap-2 px-3 pt-3 pb-3.5">
          <NameRow plant={plant} nameClass="text-body-2-bold" />
          <span className="text-caption-2-regular text-text-tertiary">
            D+{plant.daysGrown} · {plant.intervalDays}일마다
          </span>
        </span>
      </Link>
    </li>
  );
}
