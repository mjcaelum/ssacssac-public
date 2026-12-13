// Figma Feed/Filter Tab (2137:3828). 피드 상단 탭(전체 / 인기 / 시즌 N …). 고른 탭만 진한 글자.
import type { ButtonHTMLAttributes } from "react";

export function FeedFilterTab({ selected, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { selected: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`whitespace-nowrap text-title-2 ${selected ? "text-text-primary" : "text-text-disabled"} ${className}`}
      {...props}
    />
  );
}
