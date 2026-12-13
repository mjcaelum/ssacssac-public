// Figma Admin/Input의 Trailing icon(드롭다운) 변형. 네이티브 <select>에 모양만 입힌다.
import type { SelectHTMLAttributes } from "react";
import { IconChevronDown } from "@/components/icons";

export function AdminSelect({ className = "", children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={`relative block ${className}`}>
      <select
        className="w-full appearance-none rounded-md border border-border-default bg-bg-default py-3 pr-9 pl-3.5 text-body-2-regular text-text-primary focus-visible:outline-2 focus-visible:outline-border-brand"
        {...props}
      >
        {children}
      </select>
      <IconChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-icon-subtle" aria-hidden />
    </span>
  );
}
