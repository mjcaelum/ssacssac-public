// Figma Sheet/Option Row (2087:10981). 선택 시트의 한 줄(공개 범위, 둔 곳, 정렬 등). 고른 줄은 초록 + 체크.
import type { ButtonHTMLAttributes } from "react";
import { IconCheck } from "@/components/icons";

/** 시트의 동작 줄(체크 없는 한 줄: 기록 메뉴, 모임 메뉴, 사진 바꾸기 등). 덧붙는 클래스는 뒤에 붙인다 */
export const sheetActionRowClass = "flex h-14 w-full items-center px-gutter text-left text-body-1-medium";

export function SheetOptionRow({ selected, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { selected: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`flex h-14 w-full items-center gap-3 px-gutter text-left ${
        selected ? "bg-bg-brand-weak text-body-1-bold text-text-brand" : "bg-bg-default text-body-1-medium text-text-primary"
      }`}
      {...props}
    >
      <span className="flex-1">{children}</span>
      {selected && <IconCheck className="size-[22px] text-icon-brand" />}
    </button>
  );
}
