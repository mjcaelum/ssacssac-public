"use client";
// 검색 바: Input/Search + 취소. 입력하고 키보드의 검색(엔터)을 누르면 /search?q= 로 바꾼다(기록이 쌓이지 않게 replace).
// 취소 → 들어온 곳(피드 탭)으로. 바로 열었으면 피드 탭으로.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SearchInput } from "@/components/ui/SearchInput";
import { SEARCH_QUERY_MAX } from "@/lib/domain/constants";

export function SearchBar({ initial }: { initial: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  return (
    <form
      role="search"
      className="sticky top-0 z-(--z-sticky) flex items-center gap-3 bg-bg-default px-gutter pt-[calc(6px+env(safe-area-inset-top))] pb-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        const q = value.trim();
        (document.activeElement as HTMLElement | null)?.blur(); // 결과를 가리는 키보드 내리기
        router.replace(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
      }}
    >
      <SearchInput
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onClear={() => setValue("")}
        placeholder="식물 이름, 닉네임, 글 내용"
        aria-label="검색어"
        enterKeyHint="search"
        maxLength={SEARCH_QUERY_MAX}
        autoFocus={!initial}
        className="min-w-0 flex-1"
      />
      <button
        type="button"
        onClick={() => (window.history.length > 1 ? router.back() : router.replace("/feed"))}
        className="shrink-0 text-body-1-medium text-text-secondary"
      >
        취소
      </button>
    </form>
  );
}
