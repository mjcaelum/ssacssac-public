// Figma Sheet/Plant Row (2087:11020). 식물 선택 시트의 내 식물 줄: 대표 사진, 별명, 시즌 태그, D+N. 고른 식물은 초록 + 체크.
import type { ButtonHTMLAttributes } from "react";
import { IconCheck, IconImage } from "@/components/icons";
import { Tag } from "./Tag";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  selected: boolean;
  name: string;
  days: string;
  photoUrl: string | null;
  seasonTag?: string;
  seasonTagTone?: "brand" | "grey"; // 지난 시즌 씨앗은 회색 (M-MY-02 식물 선택 시트 2066:10426)
};

export function SheetPlantRow({ selected, name, days, photoUrl, seasonTag, seasonTagTone = "brand", ...props }: Props) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`flex w-full items-center gap-3 px-gutter py-2.5 text-left ${selected ? "bg-bg-brand-weak" : "bg-bg-default"}`}
      {...props}
    >
      <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md bg-bg-placeholder">
        {photoUrl ? (
          // shortcut: Storage 사진이라 <img>. next/image remotePatterns는 사진 업로드(M2)에서 정한다.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photoUrl} alt="" className="size-full object-cover" />
        ) : (
          <IconImage className="size-4 text-icon-subtle" />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-body-1-bold text-text-primary">{name}</span>
          {seasonTag && <Tag tone={seasonTagTone}>{seasonTag}</Tag>}
        </span>
        <span className="text-caption-1-regular text-text-tertiary">{days}</span>
      </span>
      {selected && <IconCheck className="size-[22px] text-icon-brand" />}
    </button>
  );
}
