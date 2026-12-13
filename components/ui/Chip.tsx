// Figma Chip (7:2837). 고른 칩만 초록.
import type { ButtonHTMLAttributes } from "react";

export function Chip({ selected, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { selected: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`inline-flex h-9 min-w-[60px] shrink-0 items-center justify-center lift-h whitespace-nowrap rounded-full px-3.5 text-label-medium ${
        selected ? "bg-bg-brand text-text-on-brand" : "bg-bg-subtle text-text-secondary"
      } ${className}`}
      {...props}
    />
  );
}
