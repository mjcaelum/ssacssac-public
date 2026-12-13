// Figma Chip/Plant (2482:32556): 모임이 함께 키우는 식물 종류 칩(새싹 아이콘 + 종류 이름). 누르지 않는 표시.
import { IconSproutFill } from "@/components/icons";

export function ChipPlant({ name }: { name: string }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-bg-subtle px-2 lift-py-0.5 text-caption-2-medium whitespace-nowrap text-text-secondary">
      <IconSproutFill className="size-3.5" />
      {name}
    </span>
  );
}
