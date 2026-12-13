"use client";
// M-FD-01 식물 종류 필터 시트 (Figma 2116:3192): 이름 검색 + "전체 식물"(기본) + 공개 글의 식물 종류. 하나만 고른다.
import { useState } from "react";
import { SearchInput } from "@/components/ui/SearchInput";
import { Sheet } from "@/components/ui/Sheet";
import { SheetOptionRow } from "@/components/ui/SheetOptionRow";
import { useDelayedSearch } from "@/components/user/useDelayedSearch";
import { SPECIES_QUERY_MAX } from "@/lib/domain/constants";
import { getFeedSpeciesOptions } from "@/lib/server/actions/feed";

type Props = { open: boolean; selected: string | null; onClose: () => void; onPick: (species: string | null) => void };

const optionsOrEmpty = (term: string) => getFeedSpeciesOptions(term).catch((): string[] => []);

export function SpeciesFilterSheet({ open, selected, onClose, onPick }: Props) {
  const [q, setQ] = useState("");
  const term = q.trim().slice(0, SPECIES_QUERY_MAX);
  const options = useDelayedSearch(term, optionsOrEmpty, open);

  return (
    <Sheet open={open} onClose={onClose} title="식물 종류">
      <div className="flex flex-col gap-2 px-gutter pb-1">
        <SearchInput
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onClear={() => setQ("")}
          placeholder="식물 이름으로 찾기"
          aria-label="식물 종류 검색"
          maxLength={SPECIES_QUERY_MAX}
        />
        <p className="text-caption-1-regular text-text-tertiary">공개 글에 연결된 식물 종류만 보여요</p>
      </div>
      <div className="min-h-[30dvh] pb-4" aria-live="polite">
        {!term && (
          <SheetOptionRow selected={selected === null} onClick={() => onPick(null)}>
            전체 식물
          </SheetOptionRow>
        )}
        {options?.map((name) => (
          <SheetOptionRow key={name} selected={selected === name} onClick={() => onPick(name)}>
            {name}
          </SheetOptionRow>
        ))}
        {options === null && <p className="py-6 text-center text-label-regular text-text-tertiary">찾는 중이에요</p>}
        {options?.length === 0 && term && <p className="py-6 text-center text-label-regular text-text-tertiary">찾는 식물이 없어요</p>}
      </div>
    </Sheet>
  );
}
