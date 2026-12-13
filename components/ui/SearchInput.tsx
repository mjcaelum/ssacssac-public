"use client";
// Figma Input/Search (2137:3816). 피드 검색, 식물 종류 검색·필터 시트에서 같이 쓴다. 글자 16px(iOS 확대 방지).
import type { InputHTMLAttributes } from "react";
import { IconClose, IconSearch } from "@/components/icons";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value"> & { value: string; onClear: () => void };

export function SearchInput({ value, onClear, className = "", ...props }: Props) {
  return (
    <div className={`flex items-center gap-2 rounded-md bg-bg-subtle px-3.5 py-3 ${className}`}>
      <IconSearch className="size-5 shrink-0 text-text-tertiary" />
      <input
        type="search"
        value={value}
        className="min-w-0 flex-1 bg-transparent text-body-1-bold text-text-primary caret-bg-brand outline-none placeholder:font-medium placeholder:text-text-disabled [&::-webkit-search-cancel-button]:appearance-none"
        {...props}
      />
      {value && (
        <button type="button" aria-label="지우기" onClick={onClear} className="shrink-0 text-text-tertiary">
          <IconClose className="size-[18px]" />
        </button>
      )}
    </div>
  );
}
