// Figma Dropdown/Sort (2137:3832). 정렬(최신순/인기순) 시트를 여는 버튼. 인기 탭에서는 쓰는 곳에서 숨긴다.
import type { ButtonHTMLAttributes } from "react";
import { IconChevronDown } from "@/components/icons";

export function DropdownSort({ children, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      className={`inline-flex items-center gap-0.5 py-1 text-label-medium text-text-secondary ${className}`}
      {...props}
    >
      {children}
      <IconChevronDown className="size-4" />
    </button>
  );
}
