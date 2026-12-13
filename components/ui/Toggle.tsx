"use client";
// Figma Toggle (2137:3809). 48×28 스위치. 이름은 aria-label 또는 aria-labelledby로 준다.
// disabled면 흐리게 보이고 누를 수 없다(시안에 없는 상태, 씨앗으로 저장한 식물).
import type { ButtonHTMLAttributes } from "react";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onChange"> & {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
};

export function Toggle({ checked, onCheckedChange, className = "", ...props }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50 ${checked ? "bg-bg-brand" : "bg-border-strong"} ${className}`}
      {...props}
    >
      <span
        className={`absolute top-[3px] left-[3px] size-[22px] rounded-full bg-bg-default transition-transform ${checked ? "translate-x-5" : ""}`}
      />
    </button>
  );
}
