// Figma Admin/Segment Item (2031:4825). 고른 항목만 흰 바탕 + 진한 글자. 묶음 컨테이너는 시안에 없어 쓰는 화면이 flex로 나란히 둔다.
import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps } from "react";

const itemClass = (active: boolean) =>
  `whitespace-nowrap rounded-[9px] px-[18px] py-2 text-label-medium ${active ? "bg-bg-default font-bold text-text-primary shadow-[0_1px_1.5px_rgb(0_0_0/0.06)]" : "text-text-tertiary"}`;

/** 탭처럼 주소(?stage= 등)를 바꾸는 항목. */
export function AdminSegmentLink({ active = false, className = "", ...props }: ComponentProps<typeof Link> & { active?: boolean }) {
  return <Link aria-current={active ? "true" : undefined} className={`${itemClass(active)} ${className}`} {...props} />;
}

export function AdminSegmentItem({ active = false, className = "", type = "button", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type={type}
      aria-pressed={active}
      className={`${itemClass(active)} ${className}`}
      {...props}
    />
  );
}
