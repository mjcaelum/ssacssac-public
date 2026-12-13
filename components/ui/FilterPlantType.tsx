// Figma Filter/Plant Type (2137:3841). 고르기 전: 깔때기 아이콘만, 고른 뒤: 초록 아이콘 + 종류 이름. 전체 탭에서만 보인다.
import type { ButtonHTMLAttributes } from "react";
import { IconFilter } from "@/components/icons";

export function FilterPlantType({
  label,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string | null }) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={label ? `식물 종류: ${label}` : "식물 종류 고르기"}
      className={`inline-flex items-center gap-1 py-1 ${className}`}
      {...props}
    >
      {label ? (
        <>
          <IconFilter className="size-4 text-icon-brand" />
          <span className="text-label-medium text-text-brand">{label}</span>
        </>
      ) : (
        <IconFilter className="size-5 text-icon-default" />
      )}
    </button>
  );
}
