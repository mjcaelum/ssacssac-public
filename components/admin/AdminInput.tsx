// Figma Admin/Input (114:11881). Single 48px / Multi 96px. 값이 있고 없고는 value·placeholder로 정해진다. 드롭다운(Trailing icon)은 쓰는 화면이 생길 때 더한다.
import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";

const base =
  "w-full border border-border-default bg-bg-default px-3.5 text-body-2-regular text-text-primary placeholder:text-text-disabled focus-visible:outline-2 focus-visible:outline-border-brand";

export function AdminInput({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${base} rounded-md py-3 ${className}`} {...props} />;
}

export function AdminTextarea({ className = "", ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${base} h-24 resize-none rounded-lg py-[13px] ${className}`} {...props} />;
}

/** 글자 수 "n / 최대자"(최대에 닿으면 빨강) */
export function AdminCount({ n, max }: { n: number; max: number }) {
  return (
    <span className={n >= max ? "text-text-danger" : undefined}>
      {n} / {max}자
    </span>
  );
}
