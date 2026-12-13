// Figma Admin/Search (114:11895). 표 위 검색창. aria-label(또는 aria-labelledby)을 꼭 넘긴다.
import type { InputHTMLAttributes } from "react";
import { IconSearch } from "@/components/icons";

export function AdminSearch({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`flex w-80 items-center gap-2 rounded-md border border-border-default bg-bg-default px-3 py-[9px] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-border-brand ${className}`}>
      <IconSearch className="size-4 shrink-0 text-icon-subtle" aria-hidden />
      <input type="search" className="min-w-0 flex-1 bg-transparent text-label-medium text-text-primary outline-none placeholder:text-text-disabled" {...props} />
    </label>
  );
}
